import importlib
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest
from fastapi.testclient import TestClient


@pytest.fixture
def api(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql+asyncpg://test:test@127.0.0.1/test")
    monkeypatch.setenv("JWT_SECRET", "test-secret-for-user-creation-at-least-32-bytes")
    monkeypatch.setenv("ADMIN_EMAIL", "admin@example.com")
    monkeypatch.setenv("ADMIN_PASSWORD", "configured-test-password")
    server = importlib.import_module("finance_server")
    users = [
        {
            "id": "admin-id",
            "name": "Admin",
            "email": "admin@example.com",
            "active": True,
            "password_hash": server.hash_password("admin-test-password"),
        },
        {
            "id": "user-id",
            "name": "User",
            "email": "user@example.com",
            "active": True,
            "is_admin": True,
            "password_hash": server.hash_password("user-test-password"),
        },
    ]

    async def find_one(query):
        return next((user for user in users if all(user.get(key) == value for key, value in query.items())), None)

    async def insert_one(user):
        users.append(user)

    monkeypatch.setattr(
        server,
        "db",
        SimpleNamespace(users=SimpleNamespace(
            find_one=AsyncMock(side_effect=find_one),
            insert_one=AsyncMock(side_effect=insert_one),
        )),
    )
    return TestClient(server.app), users, server


def test_admin_creates_user_without_changing_session(api):
    client, users, server = api
    login = client.post("/api/auth/login", json={"email": "admin@example.com", "password": "admin-test-password"})
    assert login.status_code == 200
    assert login.json()["is_admin"] is True
    response = client.post("/api/users", json={"name": "  Nova Pessoa  ", "email": "NOVA@example.com", "password": "senha-inicial"})
    assert response.status_code == 201
    assert response.json()["name"] == "Nova Pessoa"
    assert response.json()["email"] == "nova@example.com"
    assert response.json()["is_admin"] is False
    assert "password_hash" not in response.json()
    assert "token" not in response.json()
    assert "set-cookie" not in response.headers
    assert client.get("/api/auth/me").json()["id"] == "admin-id"
    assert server.verify_password("senha-inicial", users[-1]["password_hash"])
    new_login = client.post("/api/auth/login", json={"email": "nova@example.com", "password": "senha-inicial"})
    assert new_login.status_code == 200
    assert new_login.json()["id"] == response.json()["id"]
    assert new_login.json()["is_admin"] is False


def test_creation_requires_configured_administrator(api, monkeypatch):
    client, users, _ = api
    payload = {"name": "Nova Pessoa", "email": "nova@example.com", "password": "senha-inicial"}
    assert client.post("/api/users", json=payload).status_code == 401
    login = client.post("/api/auth/login", json={"email": "user@example.com", "password": "user-test-password"})
    assert login.json()["is_admin"] is False
    assert client.post("/api/users", json=payload).status_code == 403
    client.post("/api/auth/login", json={"email": "admin@example.com", "password": "admin-test-password"})
    monkeypatch.delenv("ADMIN_EMAIL")
    assert client.get("/api/auth/me").json()["is_admin"] is False
    assert client.post("/api/users", json=payload).status_code == 403
    assert len(users) == 2


def test_creation_rejects_duplicate_and_invalid_data(api):
    client, users, _ = api
    client.post("/api/auth/login", json={"email": "admin@example.com", "password": "admin-test-password"})
    payload = {"name": "Nova Pessoa", "email": "USER@example.com", "password": "senha-inicial"}
    assert client.post("/api/users", json=payload).status_code == 409
    for changes in ({"email": "invalido"}, {"name": "  "}, {"password": "curta"}, {"password": "é" * 37}):
        assert client.post("/api/users", json={**payload, **changes}).status_code == 422
    assert len(users) == 2


def test_public_registration_remains_available(api):
    client, _, _ = api
    response = client.post("/api/auth/register", json={"name": "Pessoa", "email": "pessoa@example.com", "password": "senha-inicial"})
    assert response.status_code == 200
    assert response.json()["is_admin"] is False
    assert "token" not in response.json()
    assert "access_token" in response.cookies
    assert client.get("/api/auth/me").json()["id"] == response.json()["id"]
