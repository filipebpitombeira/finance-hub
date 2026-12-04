import importlib
import subprocess
import time
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest
from fastapi.testclient import TestClient


def git(cwd, *args):
    return subprocess.run(["git", *args], cwd=cwd, check=True, capture_output=True, text=True).stdout.strip()


def commit_file(repo, name, content, message):
    path = repo / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    git(repo, "add", name)
    git(repo, "commit", "-q", "-m", message)


@pytest.fixture
def repos(tmp_path):
    remote = tmp_path / "remote.git"
    git(tmp_path, "init", "-q", "--bare", "-b", "main", str(remote))
    author = tmp_path / "author"
    git(tmp_path, "clone", "-q", str(remote), str(author))
    for repo_config in (("user.email", "dev@example.com"), ("user.name", "Dev")):
        git(author, "config", *repo_config)
    git(author, "checkout", "-q", "-b", "main")
    commit_file(author, "VERSION", "1.0.0\n", "Versão inicial")
    commit_file(author, "frontend/src/app.js", "v1\n", "Frontend inicial")
    git(author, "push", "-q", "origin", "main")
    install = tmp_path / "install"
    git(tmp_path, "clone", "-q", "-b", "main", str(remote), str(install))
    return SimpleNamespace(remote=remote, author=author, install=install)


@pytest.fixture
def api(monkeypatch, repos):
    monkeypatch.setenv("DATABASE_URL", "postgresql+asyncpg://test:test@127.0.0.1/test")
    monkeypatch.setenv("JWT_SECRET", "test-secret-for-system-updates-at-least-32-bytes")
    monkeypatch.setenv("ADMIN_EMAIL", "admin@example.com")
    monkeypatch.setenv("ADMIN_PASSWORD", "configured-test-password")
    monkeypatch.setenv("UPDATE_REPO_DIR", str(repos.install))
    monkeypatch.setenv("UPDATE_RESTART_MODE", "none")
    server = importlib.import_module("finance_server")
    updates = importlib.import_module("system_update")
    updates.job.__init__()
    updates.check_cache.clear()
    users = [
        {"id": "admin-id", "name": "Admin", "email": "admin@example.com", "active": True,
         "password_hash": server.hash_password("admin-test-password")},
        {"id": "user-id", "name": "User", "email": "user@example.com", "active": True,
         "password_hash": server.hash_password("user-test-password")},
    ]
    settings = {}

    async def find_user(query):
        return next((user for user in users if all(user.get(key) == value for key, value in query.items())), None)

    async def find_setting(query, projection=None):
        return dict(settings[query["id"]]) if query["id"] in settings else None

    async def replace_setting(query, document, upsert=False):
        settings[query["id"]] = dict(document)

    monkeypatch.setattr(server, "db", SimpleNamespace(
        users=SimpleNamespace(find_one=AsyncMock(side_effect=find_user)),
        system_settings=SimpleNamespace(
            find_one=AsyncMock(side_effect=find_setting),
            replace_one=AsyncMock(side_effect=replace_setting),
        ),
    ))
    monkeypatch.setattr(server.app.router, "on_startup", [])
    monkeypatch.setattr(server.app.router, "on_shutdown", [])
    with TestClient(server.app) as client:
        yield client, settings


def login(client, email, password):
    assert client.post("/api/auth/login", json={"email": email, "password": password}).status_code == 200


def enable(client):
    response = client.put("/api/system/updates/settings", json={"enabled": True, "password": "admin-test-password"})
    assert response.status_code == 200


def wait_for_job(client):
    for _ in range(100):
        status = client.get("/api/system/updates/status").json()
        if status["state"] != "running":
            return status
        time.sleep(0.05)
    raise AssertionError("A atualização não terminou")


def test_only_the_owner_can_use_updates(api):
    client, _ = api
    assert client.get("/api/system/updates").status_code == 401
    login(client, "user@example.com", "user-test-password")
    assert client.get("/api/system/updates").status_code == 403
    assert client.put("/api/system/updates/settings", json={"enabled": True, "password": "user-test-password"}).status_code == 403
    assert client.post("/api/system/updates/apply").status_code == 403


def test_enabling_requires_password_and_check_requires_enabled(api):
    client, settings = api
    login(client, "admin@example.com", "admin-test-password")
    overview = client.get("/api/system/updates").json()
    assert overview["enabled"] is False
    assert overview["current"]["version"] == "1.0.0"
    assert client.get("/api/system/updates/check").status_code == 409
    assert client.post("/api/system/updates/apply").status_code == 409
    assert client.put("/api/system/updates/settings", json={"enabled": True}).status_code == 403
    assert client.put("/api/system/updates/settings", json={"enabled": True, "password": "errada"}).status_code == 403
    enable(client)
    assert settings["updates"]["enabled"] is True
    assert client.get("/api/system/updates/check").json()["available"] is False
    assert client.put("/api/system/updates/settings", json={"enabled": False}).status_code == 200
    assert client.get("/api/system/updates/check").status_code == 409


def test_detects_and_applies_new_version(api, repos):
    client, settings = api
    login(client, "admin@example.com", "admin-test-password")
    enable(client)
    commit_file(repos.author, "VERSION", "1.1.0\n", "Nova versão")
    commit_file(repos.author, "frontend/src/app.js", "v2\n", "Melhora a tela")
    git(repos.author, "push", "-q", "origin", "main")

    check = client.get("/api/system/updates/check", params={"force": True}).json()
    assert check["available"] is True
    assert check["can_apply"] is True
    assert check["behind"] == 2
    assert check["latest"]["version"] == "1.1.0"
    assert [item["message"] for item in check["commits"]] == ["Melhora a tela", "Nova versão"]
    assert check["changes"]["frontend"] is True and check["changes"]["backend"] is False

    assert client.post("/api/system/updates/apply").status_code == 202
    status = wait_for_job(client)
    assert status["state"] == "success", status["log"]
    assert status["restart"] == "none"
    assert git(repos.install, "rev-parse", "HEAD") == git(repos.author, "rev-parse", "HEAD")
    assert (repos.install / "VERSION").read_text(encoding="utf-8").strip() == "1.1.0"
    assert settings["updates"]["last_update"]["state"] == "success"
    assert client.get("/api/system/updates/check", params={"force": True}).json()["available"] is False


def test_local_changes_block_the_update(api, repos):
    client, _ = api
    login(client, "admin@example.com", "admin-test-password")
    enable(client)
    commit_file(repos.author, "VERSION", "1.1.0\n", "Nova versão")
    git(repos.author, "push", "-q", "origin", "main")
    (repos.install / "frontend/src/app.js").write_text("alterado localmente\n", encoding="utf-8")
    before = git(repos.install, "rev-parse", "HEAD")

    check = client.get("/api/system/updates/check", params={"force": True}).json()
    assert check["available"] is True
    assert check["can_apply"] is False
    assert "modificados localmente" in check["blocked_reason"]
    client.post("/api/system/updates/apply")
    assert wait_for_job(client)["state"] == "failed"
    assert git(repos.install, "rev-parse", "HEAD") == before
