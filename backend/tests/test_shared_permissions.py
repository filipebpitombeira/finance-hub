import importlib
from copy import deepcopy
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient


class Cursor:
    def __init__(self, documents):
        self.documents = documents

    def sort(self, *_):
        return self

    async def to_list(self, _=None):
        return deepcopy(self.documents)


class Collection:
    def __init__(self, documents=()):
        self.documents = list(documents)

    def find(self, query=None, projection=None):
        return Cursor([document for document in self.documents if all(document.get(k) == v for k, v in (query or {}).items())])

    async def find_one(self, query, projection=None):
        matches = await self.find(query).to_list()
        return matches[0] if matches else None

    async def insert_one(self, document):
        self.documents.append(deepcopy(document))

    async def insert_many(self, documents):
        self.documents.extend(deepcopy(documents))

    async def update_one(self, query, update):
        for document in self.documents:
            if all(document.get(k) == v for k, v in query.items()):
                document.update(deepcopy(update["$set"]))
                return SimpleNamespace(matched_count=1)
        return SimpleNamespace(matched_count=0)

    async def delete_one(self, query):
        for document in self.documents:
            if all(document.get(k) == v for k, v in query.items()):
                self.documents.remove(document)
                return SimpleNamespace(deleted_count=1)
        return SimpleNamespace(deleted_count=0)


@pytest.fixture
def api(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql+asyncpg://test:test@127.0.0.1/test")
    monkeypatch.setenv("JWT_SECRET", "test-secret-for-user-creation-at-least-32-bytes")
    monkeypatch.setenv("ADMIN_EMAIL", "admin@example.com")
    monkeypatch.setenv("ADMIN_PASSWORD", "configured-test-password")
    server = importlib.import_module("finance_server")
    users = Collection([
        {"id": "admin", "name": "Admin", "email": "admin@example.com", "active": True, "password_hash": server.hash_password("admin-test-password")},
        {"id": "other", "name": "Other", "email": "other@example.com", "active": True, "password_hash": server.hash_password("other-test-password")},
    ])
    db = SimpleNamespace(
        users=users,
        accounts=Collection([
            {"id": "admin-account", "user_id": "admin", "name": "Admin account", "type": "Carteira", "initial_balance": 100},
            {"id": "other-account", "user_id": "other", "name": "Private account", "type": "Carteira", "initial_balance": 50},
        ]),
        cards=Collection(), transactions=Collection(), categories=Collection(),
        recurrences=Collection(), budgets=Collection(), goals=Collection(),
    )
    monkeypatch.setattr(server, "db", db)
    return TestClient(server.app), db, server


def headers(server, user_id, email):
    return {"Authorization": f"Bearer {server.token_for(user_id, email)}"}


def test_shared_access_is_scoped_and_enforced_on_every_request(api):
    client, db, server = api
    admin = headers(server, "admin", "admin@example.com")
    other = headers(server, "other", "other@example.com")
    assert client.get("/api/users", headers=other).status_code == 403
    assert client.put("/api/users/other/access", headers=other, json={"shared": True, "permissions": ["accounts:view"]}).status_code == 403
    assert client.put("/api/users/other/access", headers=admin, json={"shared": True, "permissions": []}).status_code == 200
    assert client.get("/api/accounts", headers=other).status_code == 403
    assert client.get("/api/dashboard", headers=other).status_code == 403
    assert client.get("/api/backup", headers=other).status_code == 403
    assert client.post("/api/assistant/chat", headers=other, json={"message": "Olá"}).status_code == 403

    assert client.put("/api/users/other/access", headers=admin, json={"shared": True, "permissions": ["accounts:view"]}).status_code == 200
    accounts = client.get("/api/accounts", headers=other)
    assert accounts.status_code == 200
    assert [item["id"] for item in accounts.json()] == ["admin-account"]
    account = {"name": "Shared", "type": "Carteira", "initial_balance": 10}
    assert client.post("/api/accounts", headers=other, json=account).status_code == 403
    assert client.put("/api/accounts/admin-account", headers=other, json=account).status_code == 403
    assert client.delete("/api/accounts/admin-account", headers=other).status_code == 403

    access = ["accounts:view", "accounts:create", "accounts:edit", "accounts:delete"]
    assert client.put("/api/users/other/access", headers=admin, json={"shared": True, "permissions": access}).status_code == 200
    created = client.post("/api/accounts", headers=other, json=account)
    assert created.status_code == 200
    assert created.json()["user_id"] == "admin"
    assert client.put(f"/api/accounts/{created.json()['id']}", headers=other, json={**account, "name": "Alterada"}).status_code == 200
    assert client.delete(f"/api/accounts/{created.json()['id']}", headers=other).status_code == 200
    assert client.put("/api/users/other/access", headers=admin, json={"shared": True, "permissions": []}).status_code == 200
    assert client.get("/api/accounts", headers=other).status_code == 403
    assert client.put("/api/users/other/access", headers=admin, json={"shared": False, "permissions": []}).status_code == 200
    assert [item["id"] for item in client.get("/api/accounts", headers=other).json()] == ["other-account"]
    assert len(db.accounts.documents) == 2


def test_admin_creates_shared_user_and_validates_permissions(api):
    client, db, server = api
    admin = headers(server, "admin", "admin@example.com")
    response = client.post("/api/users", headers=admin, json={"name": "New User", "email": "new@example.com", "password": "test-password"})
    assert response.status_code == 201
    created = response.json()
    assert created["shared_owner_id"] == "admin"
    assert created["permissions"] == []
    new_user = headers(server, created["id"], created["email"])
    assert client.get("/api/accounts", headers=new_user).status_code == 403
    assert client.put("/api/users/admin/access", headers=admin, json={"shared": True, "permissions": []}).status_code == 400
    for permissions in (["accounts:edit"], ["transactions:view", "transactions:create"], ["planning:view", "planning:edit"], ["unknown:view"]):
        assert client.put("/api/users/other/access", headers=admin, json={"shared": True, "permissions": permissions}).status_code == 422
    assert client.put("/api/users/other/access", headers=admin, json={"shared": False, "permissions": ["accounts:view"]}).status_code == 422
    db.users.documents[0]["active"] = False
    assert client.get("/api/accounts", headers=new_user).status_code == 403


def test_budget_upsert_requires_correct_action(api):
    client, db, server = api
    admin = headers(server, "admin", "admin@example.com")
    other = headers(server, "other", "other@example.com")
    db.categories.documents.append({"id": "category", "user_id": "admin", "name": "Mercado", "type": "expense"})
    payload = {"category": "Mercado", "month": "2026-11", "amount": 100}
    permissions = ["planning:view", "planning:create", "categories:view"]
    assert client.put("/api/users/other/access", headers=admin, json={"shared": True, "permissions": permissions}).status_code == 200
    assert client.post("/api/budgets", headers=other, json=payload).status_code == 200
    assert client.post("/api/budgets", headers=other, json={**payload, "amount": 200}).status_code == 403
    permissions = ["planning:view", "planning:edit", "categories:view"]
    assert client.put("/api/users/other/access", headers=admin, json={"shared": True, "permissions": permissions}).status_code == 200
    assert client.post("/api/budgets", headers=other, json={**payload, "month": "2026-12"}).status_code == 403
    assert client.post("/api/budgets", headers=other, json={**payload, "amount": 200}).status_code == 200


@pytest.mark.parametrize(
    ("method", "path", "payload"),
    [
        ("GET", "/api/accounts", None),
        ("POST", "/api/accounts", {"name": "Conta", "type": "Carteira", "initial_balance": 0}),
        ("PUT", "/api/accounts/example", {"name": "Conta", "type": "Carteira", "initial_balance": 0}),
        ("DELETE", "/api/accounts/example", None),
        ("GET", "/api/cards", None),
        ("POST", "/api/cards", {"name": "Cartão", "brand": "Visa", "last4": "1234", "limit": 100, "closing_day": 1, "due_day": 10}),
        ("PUT", "/api/cards/example", {"name": "Cartão", "brand": "Visa", "last4": "1234", "limit": 100, "closing_day": 1, "due_day": 10}),
        ("DELETE", "/api/cards/example", None),
        ("GET", "/api/transactions", None),
        ("POST", "/api/transactions", {"type": "expense", "description": "Teste", "amount": 1, "category": "Mercado", "account_id": "example", "date": "2026-11-12"}),
        ("POST", "/api/transactions/import", {"transactions": [{"type": "expense", "description": "Teste", "amount": 1, "category": "Mercado", "account_id": "example", "date": "2026-11-12"}]}),
        ("PUT", "/api/transactions/example", {"type": "expense", "description": "Teste", "amount": 1, "category": "Mercado", "account_id": "example", "date": "2026-11-12"}),
        ("DELETE", "/api/transactions/example", None),
        ("GET", "/api/recurrences", None),
        ("POST", "/api/recurrences", {"type": "expense", "description": "Teste", "amount": 1, "category": "Mercado", "account_id": "example", "frequency": "monthly", "next_due_date": "2026-11-12"}),
        ("POST", "/api/recurrences/example/confirm", None),
        ("DELETE", "/api/recurrences/example", None),
        ("GET", "/api/categories", None),
        ("POST", "/api/categories", {"name": "Teste", "type": "expense"}),
        ("PUT", "/api/categories/example", {"name": "Teste", "type": "expense"}),
        ("DELETE", "/api/categories/example", None),
        ("GET", "/api/budgets", None),
        ("POST", "/api/budgets", {"category": "Mercado", "month": "2026-11", "amount": 100}),
        ("DELETE", "/api/budgets/example", None),
        ("GET", "/api/goals", None),
        ("POST", "/api/goals", {"name": "Meta", "target_amount": 100}),
        ("PUT", "/api/goals/example", {"name": "Meta", "target_amount": 100}),
        ("DELETE", "/api/goals/example", None),
        ("GET", "/api/dashboard", None),
        ("GET", "/api/backup", None),
        ("POST", "/api/assistant/chat", {"message": "Olá"}),
    ],
)
def test_unpermitted_financial_routes_are_blocked(api, method, path, payload):
    client, _, server = api
    admin = headers(server, "admin", "admin@example.com")
    other = headers(server, "other", "other@example.com")
    assert client.put("/api/users/other/access", headers=admin, json={"shared": True, "permissions": []}).status_code == 200
    assert client.request(method, path, headers=other, json=payload).status_code == 403


def test_dashboard_requires_all_modules_and_shared_backup_is_blocked(api):
    client, _, server = api
    admin = headers(server, "admin", "admin@example.com")
    other = headers(server, "other", "other@example.com")
    permissions = [f"{module}:view" for module in server.FINANCIAL_MODULES]
    assert client.put("/api/users/other/access", headers=admin, json={"shared": True, "permissions": permissions}).status_code == 200
    dashboard = client.get("/api/dashboard", headers=other)
    assert dashboard.status_code == 200
    assert dashboard.json()["total_balance"] == 100
    assert client.get("/api/backup", headers=other).status_code == 403
    permissions.remove("cards:view")
    assert client.put("/api/users/other/access", headers=admin, json={"shared": True, "permissions": permissions}).status_code == 200
    assert client.get("/api/dashboard", headers=other).status_code == 403


def test_shared_category_view_does_not_create_default_records(api):
    client, db, server = api
    admin = headers(server, "admin", "admin@example.com")
    other = headers(server, "other", "other@example.com")
    assert client.put("/api/users/other/access", headers=admin, json={"shared": True, "permissions": ["categories:view"]}).status_code == 200
    assert client.get("/api/categories", headers=other).json() == []
    assert db.categories.documents == []


def test_admin_edits_user_details_without_changing_data_or_permissions(api):
    client, db, server = api
    admin = headers(server, "admin", "admin@example.com")
    other = headers(server, "other", "other@example.com")
    assert client.put("/api/users/other/access", headers=admin, json={"shared": True, "permissions": ["accounts:view"]}).status_code == 200
    response = client.put("/api/users/other", headers=admin, json={"name": "  Nome Alterado  ", "email": "NOVO@example.com"})
    assert response.status_code == 200
    assert response.json()["name"] == "Nome Alterado"
    assert response.json()["email"] == "novo@example.com"
    assert response.json()["permissions"] == ["accounts:view"]
    assert "password_hash" not in response.json()
    assert client.get("/api/accounts", headers=other).json()[0]["id"] == "admin-account"
    assert client.post("/api/auth/login", json={"email": "other@example.com", "password": "other-test-password"}).status_code == 401
    assert client.post("/api/auth/login", json={"email": "novo@example.com", "password": "other-test-password"}).status_code == 200
    assert len(db.accounts.documents) == 2


def test_admin_reset_password_revokes_old_cookie_and_bearer_tokens(api):
    client, _, server = api
    admin = headers(server, "admin", "admin@example.com")
    old_login = client.post("/api/auth/login", json={"email": "other@example.com", "password": "other-test-password"})
    old_token = old_login.cookies["access_token"]
    assert "token" not in old_login.json()
    response = client.post("/api/users/other/reset-password", headers=admin, json={"password": "nova-senha-test"})
    assert response.status_code == 200
    assert "set-cookie" not in response.headers
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {old_token}"}).status_code == 401
    assert client.get("/api/auth/me", headers=admin).status_code == 200
    assert client.post("/api/auth/login", json={"email": "other@example.com", "password": "other-test-password"}).status_code == 401
    new_login = client.post("/api/auth/login", json={"email": "other@example.com", "password": "nova-senha-test"})
    assert new_login.status_code == 200
    assert "session_version" not in new_login.json()
    assert client.get("/api/auth/me").status_code == 200
    new_token = new_login.cookies["access_token"]
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {new_token}"}).status_code == 200
    assert client.post("/api/users/other/reset-password", headers=admin, json={"password": "outra-senha-test"}).status_code == 200
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {new_token}"}).status_code == 401


def test_user_editing_and_password_reset_reject_unauthorized_or_invalid_requests(api):
    client, _, server = api
    admin = headers(server, "admin", "admin@example.com")
    other = headers(server, "other", "other@example.com")
    details = {"name": "Nome Alterado", "email": "novo@example.com"}
    password = {"password": "nova-senha-test"}
    for method, path, payload in (
        ("PUT", "/api/users/other", details),
        ("POST", "/api/users/other/reset-password", password),
    ):
        assert client.request(method, path, json=payload).status_code == 401
        assert client.request(method, path, headers=other, json=payload).status_code == 403
        assert client.request(method, path.replace("other", "admin"), headers=admin, json=payload).status_code == 400
        assert client.request(method, path.replace("other", "missing"), headers=admin, json=payload).status_code == 404
    assert client.put("/api/users/other", headers=admin, json={**details, "email": "ADMIN@example.com"}).status_code == 409
    assert client.put("/api/users/other", headers=admin, json={**details, "email": "invalido"}).status_code == 422
    assert client.put("/api/users/other", headers=admin, json={**details, "name": "  "}).status_code == 422
    for invalid in ("curta", "é" * 37):
        assert client.post("/api/users/other/reset-password", headers=admin, json={"password": invalid}).status_code == 422


@pytest.mark.parametrize("shared", [False, True])
def test_regular_user_can_change_only_own_password_in_profile(api, shared):
    client, db, server = api
    admin = headers(server, "admin", "admin@example.com")
    other = headers(server, "other", "other@example.com")
    if shared:
        assert client.put("/api/users/other/access", headers=admin, json={"shared": True, "permissions": ["accounts:view"]}).status_code == 200
    profile = {"name": "Alterado", "birth_date": "1990-11-30", "avatar": ""}
    assert client.put("/api/auth/profile", headers=other, json=profile).status_code == 403
    assert db.users.documents[1]["name"] == "Other"
    assert client.put("/api/users/other/access", headers=other, json={"shared": True, "permissions": ["accounts:view", "accounts:edit"]}).status_code == 403
    assert client.post("/api/auth/change-password", headers=other, json={"current_password": "incorreta", "new_password": "nova-senha-test"}).status_code == 400
    assert client.post("/api/auth/change-password", headers=other, json={"current_password": "other-test-password", "new_password": "nova-senha-test"}).status_code == 200
    assert client.post("/api/auth/login", json={"email": "other@example.com", "password": "nova-senha-test"}).status_code == 200
    assert server.verify_password("admin-test-password", db.users.documents[0]["password_hash"])


def test_administrator_can_still_update_own_profile(api):
    client, _, server = api
    response = client.put(
        "/api/auth/profile",
        headers=headers(server, "admin", "admin@example.com"),
        json={"name": "Administrador Atualizado", "birth_date": "1990-11-30", "avatar": ""},
    )
    assert response.status_code == 200
    assert response.json()["name"] == "Administrador Atualizado"
    assert response.json()["birth_date"] == "1990-11-30"


def test_recurring_transactions_are_created_only_after_confirmation(api):
    client, db, server = api
    admin = headers(server, "admin", "admin@example.com")
    due_date = (server.date.today() - server.timedelta(days=2)).isoformat()
    response = client.post(
        "/api/recurrences",
        headers=admin,
        json={
            "type": "expense",
            "description": "Conta de luz",
            "amount": 80,
            "category": "Outros",
            "account_id": "admin-account",
            "frequency": "monthly",
            "next_due_date": due_date,
        },
    )
    assert response.status_code == 200, response.text
    recurrence = response.json()
    assert recurrence["next_due_date"] == due_date
    assert db.transactions.documents == []

    created = client.post(f"/api/recurrences/{recurrence['id']}/confirm", headers=admin)
    assert created.status_code == 200, created.text
    assert created.json()["status"] == "Pendente"
    assert created.json()["date"] == due_date
    assert len(db.transactions.documents) == 1
    assert client.post(f"/api/recurrences/{recurrence['id']}/confirm", headers=admin).status_code == 409
    assert len(db.transactions.documents) == 1
    updated = client.get("/api/recurrences", headers=admin).json()[0]
    assert updated["next_due_date"] > due_date


def test_statement_import_is_pending_and_validates_entire_batch_before_writing(api):
    client, db, server = api
    admin = headers(server, "admin", "admin@example.com")
    due_date = server.date.today().isoformat()
    payload = {
        "transactions": [
            {
                "type": "expense",
                "description": "Compra importada",
                "amount": 12.5,
                "category": "Outros",
                "account_id": "admin-account",
                "date": due_date,
                "status": "Efetivado",
            },
            {
                "type": "income",
                "description": "Crédito importado",
                "amount": 25,
                "category": "Outros",
                "account_id": "admin-account",
                "payment_method": "Transferência",
                "date": due_date,
            },
        ]
    }
    response = client.post("/api/transactions/import", headers=admin, json=payload)
    assert response.status_code == 200, response.text
    assert response.json()["imported_count"] == 2
    assert all(item["status"] == "Pendente" for item in response.json()["transactions"])
    assert len(db.transactions.documents) == 2

    invalid_payload = {
        "transactions": [
            payload["transactions"][0],
            {**payload["transactions"][1], "account_id": "missing-account"},
        ]
    }
    invalid_response = client.post("/api/transactions/import", headers=admin, json=invalid_payload)
    assert invalid_response.status_code == 404
    assert len(db.transactions.documents) == 2
