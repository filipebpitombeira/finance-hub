import importlib
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest
from fastapi.testclient import TestClient


@pytest.fixture
def api(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql+asyncpg://test:test@127.0.0.1/test")
    monkeypatch.setenv("JWT_SECRET", "test-secret-for-password-security-at-least-32-bytes")
    monkeypatch.setenv("ADMIN_EMAIL", "admin@example.com")
    monkeypatch.delenv("ADMIN_PASSWORD", raising=False)
    monkeypatch.delenv("COOKIE_SECURE", raising=False)
    monkeypatch.delenv("FRONTEND_URL", raising=False)
    server = importlib.import_module("finance_server")
    server.login_throttle.reset()
    users = [
        {"id": "admin-id", "name": "Admin", "email": "admin@example.com", "active": True,
         "password_hash": server.hash_password("admin-test-password")},
        {"id": "user-id", "name": "User", "email": "user@example.com", "active": True,
         "password_hash": server.hash_password("user-test-password")},
    ]

    def matches(user, query):
        return all(user.get(key) == value for key, value in query.items())

    async def find_one(query, projection=None):
        return next((dict(user) for user in users if matches(user, query)), None)

    async def insert_one(user):
        users.append(user)

    async def update_one(query, update):
        for user in users:
            if matches(user, query):
                user.update(update["$set"])
                return SimpleNamespace(matched_count=1)
        return SimpleNamespace(matched_count=0)

    monkeypatch.setattr(server, "db", SimpleNamespace(users=SimpleNamespace(
        find_one=AsyncMock(side_effect=find_one),
        insert_one=AsyncMock(side_effect=insert_one),
        update_one=AsyncMock(side_effect=update_one),
    )))
    return TestClient(server.app), users, server


def login(client, email, password):
    return client.post("/api/auth/login", json={"email": email, "password": password})


def test_login_returns_no_token_in_body_only_httponly_cookie(api):
    client, _, _ = api
    response = login(client, "user@example.com", "user-test-password")
    assert response.status_code == 200
    assert "token" not in response.json()
    assert "password_hash" not in response.json()
    cookie = response.headers["set-cookie"].lower()
    assert "access_token=" in cookie and "httponly" in cookie


def test_admin_is_recognised_without_plaintext_password_in_env(api):
    client, _, _ = api
    assert login(client, "admin@example.com", "admin-test-password").json()["is_admin"] is True


def test_admin_email_cannot_be_registered_or_created(api):
    client, users, _ = api
    users.pop(0)  # instalação nova, sem a conta do administrador criada
    payload = {"name": "Intruso", "email": "ADMIN@example.com", "password": "senha-qualquer"}
    assert client.post("/api/auth/register", json=payload).status_code == 409
    assert all(user["email"] != "admin@example.com" for user in users)


def test_repeated_wrong_passwords_are_blocked(api):
    client, _, server = api
    for _ in range(server.login_throttle.per_account):
        assert login(client, "user@example.com", "senha-errada").status_code == 401
    blocked = login(client, "user@example.com", "user-test-password")
    assert blocked.status_code == 429
    assert int(blocked.headers["retry-after"]) > 0
    # Outra conta no mesmo IP continua acessível até o limite por IP.
    assert login(client, "admin@example.com", "admin-test-password").status_code == 200
    server.login_throttle.reset()
    assert login(client, "user@example.com", "user-test-password").status_code == 200


def test_unknown_email_failures_also_count(api):
    client, _, server = api
    for _ in range(server.login_throttle.per_account):
        assert login(client, "ninguem@example.com", "x").status_code == 401
    assert login(client, "ninguem@example.com", "x").status_code == 429


def test_changing_password_ends_other_sessions_but_keeps_current(api):
    client, _, server = api
    other_device = TestClient(server.app)
    assert login(other_device, "user@example.com", "user-test-password").status_code == 200
    assert login(client, "user@example.com", "user-test-password").status_code == 200

    response = client.post("/api/auth/change-password", json={"current_password": "user-test-password", "new_password": "nova-senha-segura"})
    assert response.status_code == 200
    assert client.get("/api/auth/me").status_code == 200
    assert other_device.get("/api/auth/me").status_code == 401
    assert login(other_device, "user@example.com", "user-test-password").status_code == 401
    assert login(other_device, "user@example.com", "nova-senha-segura").status_code == 200


def test_wrong_current_password_is_throttled(api):
    client, _, server = api
    login(client, "user@example.com", "user-test-password")
    for _ in range(server.login_throttle.per_account):
        response = client.post("/api/auth/change-password", json={"current_password": "errada", "new_password": "nova-senha-segura"})
        assert response.status_code == 400
    response = client.post("/api/auth/change-password", json={"current_password": "user-test-password", "new_password": "nova-senha-segura"})
    assert response.status_code == 429


def test_passwords_longer_than_bcrypt_limit_are_rejected(api):
    client, _, _ = api
    long_password = "a" * 73
    assert client.post("/api/auth/register", json={"name": "Pessoa", "email": "p@example.com", "password": long_password}).status_code == 422
    login(client, "user@example.com", "user-test-password")
    response = client.post("/api/auth/change-password", json={"current_password": "user-test-password", "new_password": long_password})
    assert response.status_code == 422


@pytest.mark.parametrize(("cookie_secure", "frontend_url", "expected"), [
    (None, None, False),
    (None, "http://localhost:3000", False),
    (None, "https://financas.exemplo.com", True),
    ("false", "https://financas.exemplo.com", False),
    ("true", "http://localhost:3000", True),
])
def test_secure_cookie_follows_https_frontend(api, monkeypatch, cookie_secure, frontend_url, expected):
    _, _, server = api
    for name, value in (("COOKIE_SECURE", cookie_secure), ("FRONTEND_URL", frontend_url)):
        if value is None:
            monkeypatch.delenv(name, raising=False)
        else:
            monkeypatch.setenv(name, value)
    assert server.cookie_secure() is expected
