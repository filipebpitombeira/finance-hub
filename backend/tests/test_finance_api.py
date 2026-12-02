import os
import io
import json
import uuid
import zipfile
from datetime import date
from pathlib import Path

import requests
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "http://127.0.0.1:8001").rstrip("/")
ADMIN = {
    "email": os.environ.get("ADMIN_EMAIL", "admin@empresa.local"),
    "password": os.environ.get("ADMIN_PASSWORD", "admin123"),
}


def test_account_transaction_dashboard_flow():
    session = requests.Session()
    login = session.post(f"{BASE_URL}/api/auth/login", json=ADMIN, timeout=15)
    assert login.status_code == 200, login.text

    suffix = uuid.uuid4().hex[:8]
    account_response = session.post(
        f"{BASE_URL}/api/accounts",
        json={"name": f"Conta teste {suffix}", "type": "Conta corrente", "initial_balance": 1000.50},
        timeout=15,
    )
    assert account_response.status_code == 200, account_response.text
    account = account_response.json()
    assert account["balance"] == 1000.50

    transaction_response = session.post(
        f"{BASE_URL}/api/transactions",
        json={
            "type": "expense",
            "description": f"Compra teste {suffix}",
            "amount": 120.25,
            "category": "Alimentação",
            "account_id": account["id"],
            "date": "2026-10-04",
        },
        timeout=15,
    )
    assert transaction_response.status_code == 200, transaction_response.text
    transaction = transaction_response.json()

    income_response = session.post(
        f"{BASE_URL}/api/transactions",
        json={
            "type": "income",
            "description": f"Receita teste {suffix}",
            "amount": 49.75,
            "category": "Freelance",
            "account_id": account["id"],
            "payment_method": "Pix",
            "date": "2026-10-04",
        },
        timeout=15,
    )
    assert income_response.status_code == 200, income_response.text
    income = income_response.json()
    assert income["payment_method"] == "Pix"

    card_response = session.post(
        f"{BASE_URL}/api/cards",
        json={
            "name": f"Cartão teste {suffix}",
            "brand": "Visa",
            "last4": "1234",
            "limit": 3000,
            "closing_day": 15,
            "due_day": 25,
        },
        timeout=15,
    )
    assert card_response.status_code == 200, card_response.text
    card = card_response.json()
    assert card["last4"] == "1234"

    accounts = session.get(f"{BASE_URL}/api/accounts", timeout=15)
    account_after = next(item for item in accounts.json() if item["id"] == account["id"])
    assert round(account_after["balance"], 2) == 930.00

    dashboard = session.get(f"{BASE_URL}/api/dashboard", timeout=15)
    assert dashboard.status_code == 200, dashboard.text
    assert dashboard.json()["active_accounts"] >= 1
    assert any(item["id"] == transaction["id"] for item in dashboard.json()["recent_transactions"])
    assert any(item["id"] == income["id"] for item in dashboard.json()["recent_transactions"])
    assert session.get(f"{BASE_URL}/api/cards", timeout=15).json()[0]["id"] == card["id"]

    backup = session.get(f"{BASE_URL}/api/backup", timeout=15)
    assert backup.status_code == 200, backup.text
    assert backup.headers["content-type"].startswith("application/zip")
    with zipfile.ZipFile(io.BytesIO(backup.content)) as archive:
        assert {"accounts.json", "cards.json", "transactions.json", "profile.json", "backup-info.json"}.issubset(archive.namelist())
        archived_accounts = json.loads(archive.read("accounts.json"))
        archived_transactions = json.loads(archive.read("transactions.json"))
        archived_profile = json.loads(archive.read("profile.json"))
        assert any(item["id"] == account["id"] for item in archived_accounts)
        assert any(item["id"] == transaction["id"] for item in archived_transactions)
        assert "password_hash" not in archived_profile

    assert session.delete(f"{BASE_URL}/api/transactions/{transaction['id']}", timeout=15).status_code == 200
    assert session.delete(f"{BASE_URL}/api/transactions/{income['id']}", timeout=15).status_code == 200
    assert session.delete(f"{BASE_URL}/api/cards/{card['id']}", timeout=15).status_code == 200
    assert session.delete(f"{BASE_URL}/api/accounts/{account['id']}", timeout=15).status_code == 200


def test_transfers_pending_installments_categories_budgets_and_goals():
    session = requests.Session()
    login = session.post(f"{BASE_URL}/api/auth/login", json=ADMIN, timeout=15)
    assert login.status_code == 200, login.text
    suffix = uuid.uuid4().hex[:8]
    created_transactions = []
    account_ids = []
    card_id = None
    category_id = None
    budget_id = None
    goal_id = None

    try:
        categories = session.get(f"{BASE_URL}/api/categories", timeout=15)
        assert categories.status_code == 200, categories.text
        assert any(item["name"] == "Mercado" and item["type"] == "expense" for item in categories.json())

        category_response = session.post(
            f"{BASE_URL}/api/categories",
            json={"name": f"Lazer {suffix}", "type": "expense", "classification": "Variável", "subcategories": ["Restaurante"]},
            timeout=15,
        )
        assert category_response.status_code == 200, category_response.text
        category_id = category_response.json()["id"]
        category_name = category_response.json()["name"]

        source_response = session.post(
            f"{BASE_URL}/api/accounts",
            json={"name": f"Origem {suffix}", "type": "Conta digital", "initial_balance": 1000},
            timeout=15,
        )
        destination_response = session.post(
            f"{BASE_URL}/api/accounts",
            json={"name": f"Destino {suffix}", "type": "Vale-refeição", "initial_balance": 200},
            timeout=15,
        )
        assert source_response.status_code == destination_response.status_code == 200
        source_id = source_response.json()["id"]
        destination_id = destination_response.json()["id"]
        account_ids = [source_id, destination_id]

        transfer_response = session.post(
            f"{BASE_URL}/api/transactions",
            json={
                "type": "transfer", "description": f"Transferência {suffix}", "amount": 100,
                "account_id": source_id, "destination_account_id": destination_id,
                "status": "Efetivado", "date": date.today().isoformat(),
            },
            timeout=15,
        )
        assert transfer_response.status_code == 200, transfer_response.text
        created_transactions.append(transfer_response.json())

        card_response = session.post(
            f"{BASE_URL}/api/cards",
            json={"name": f"Parcelado {suffix}", "brand": "Visa", "last4": "6812", "limit": 1000, "closing_day": 10, "due_day": 20},
            timeout=15,
        )
        assert card_response.status_code == 200, card_response.text
        card_id = card_response.json()["id"]

        installment_response = session.post(
            f"{BASE_URL}/api/transactions",
            json={
                "type": "expense", "description": f"Compra parcelada {suffix}", "amount": 100.01,
                "category": category_name, "subcategory": "Restaurante", "card_id": card_id,
                "status": "Pendente", "installment_count": 3, "date": date.today().isoformat(),
            },
            timeout=15,
        )
        assert installment_response.status_code == 200, installment_response.text
        installments = installment_response.json()["installments"]
        created_transactions.extend(installments)
        assert [item["installment_number"] for item in installments] == [1, 2, 3]
        assert round(sum(item["amount"] for item in installments), 2) == 100.01
        assert installments[0]["subcategory"] == "Restaurante"

        accounts = session.get(f"{BASE_URL}/api/accounts", timeout=15)
        assert accounts.status_code == 200, accounts.text
        balances = {item["id"]: item["balance"] for item in accounts.json()}
        assert balances[source_id] == 900
        assert balances[destination_id] == 300

        cards = session.get(f"{BASE_URL}/api/cards", timeout=15)
        assert cards.status_code == 200, cards.text
        card = next(item for item in cards.json() if item["id"] == card_id)
        assert round(card["used"], 2) == 100.01
        assert round(card["available"], 2) == 899.99

        month = date.today().strftime("%Y-%m")
        budget_response = session.post(
            f"{BASE_URL}/api/budgets",
            json={"category": category_name, "month": month, "amount": 800},
            timeout=15,
        )
        assert budget_response.status_code == 200, budget_response.text
        budget_id = budget_response.json()["id"]
        budgets = session.get(f"{BASE_URL}/api/budgets", params={"month": month}, timeout=15)
        assert budgets.status_code == 200, budgets.text
        budget = next(item for item in budgets.json() if item["id"] == budget_id)
        assert round(budget["pending"], 2) == round(installments[0]["amount"], 2)
        assert budget["spent"] == 0

        goal_response = session.post(
            f"{BASE_URL}/api/goals",
            json={"name": f"Reserva {suffix}", "target_amount": 5000, "current_amount": 750, "target_date": "2027-12-31"},
            timeout=15,
        )
        assert goal_response.status_code == 200, goal_response.text
        goal_id = goal_response.json()["id"]
        assert session.get(f"{BASE_URL}/api/goals", timeout=15).status_code == 200

        backup_response = session.get(f"{BASE_URL}/api/backup", timeout=15)
        assert backup_response.status_code == 200, backup_response.text
        with zipfile.ZipFile(io.BytesIO(backup_response.content)) as archive:
            assert {"categories.json", "budgets.json", "goals.json"}.issubset(archive.namelist())
            archived_categories = json.loads(archive.read("categories.json"))
            archived_budgets = json.loads(archive.read("budgets.json"))
            archived_goals = json.loads(archive.read("goals.json"))
            assert any(item["id"] == category_id for item in archived_categories)
            assert any(item["id"] == budget_id for item in archived_budgets)
            assert any(item["id"] == goal_id for item in archived_goals)
    finally:
        for transaction in created_transactions:
            session.delete(f"{BASE_URL}/api/transactions/{transaction['id']}", timeout=15)
        if budget_id:
            session.delete(f"{BASE_URL}/api/budgets/{budget_id}", timeout=15)
        if goal_id:
            session.delete(f"{BASE_URL}/api/goals/{goal_id}", timeout=15)
        if card_id:
            session.delete(f"{BASE_URL}/api/cards/{card_id}", timeout=15)
        for account_id in account_ids:
            session.delete(f"{BASE_URL}/api/accounts/{account_id}", timeout=15)
        if category_id:
            session.delete(f"{BASE_URL}/api/categories/{category_id}", timeout=15)


def test_financial_records_are_scoped_to_the_authenticated_user():
    suffix = uuid.uuid4().hex[:8]
    email = f"finance-{suffix}@example.com"
    registration = requests.post(
        f"{BASE_URL}/api/auth/register",
        json={"name": "Usuário de teste", "email": email, "password": "finance12345"},
        timeout=15,
    )
    assert registration.status_code == 200, registration.text

    user_session = requests.Session()
    user_session.headers.update({"Authorization": f"Bearer {registration.json()['token']}"})
    created = user_session.post(
        f"{BASE_URL}/api/accounts",
        json={"name": f"Privada {suffix}", "type": "Carteira", "initial_balance": 25},
        timeout=15,
    )
    assert created.status_code == 200, created.text
    private_account_id = created.json()["id"]

    own_backup = user_session.get(f"{BASE_URL}/api/backup", timeout=15)
    assert own_backup.status_code == 200, own_backup.text
    with zipfile.ZipFile(io.BytesIO(own_backup.content)) as archive:
        own_accounts = json.loads(archive.read("accounts.json"))
        assert any(account["id"] == private_account_id for account in own_accounts)

    admin_session = requests.Session()
    login = admin_session.post(f"{BASE_URL}/api/auth/login", json=ADMIN, timeout=15)
    assert login.status_code == 200, login.text
    visible_accounts = admin_session.get(f"{BASE_URL}/api/accounts", timeout=15).json()
    assert all(account["id"] != private_account_id for account in visible_accounts)
    admin_backup = admin_session.get(f"{BASE_URL}/api/backup", timeout=15)
    assert admin_backup.status_code == 200, admin_backup.text
    with zipfile.ZipFile(io.BytesIO(admin_backup.content)) as archive:
        admin_accounts = json.loads(archive.read("accounts.json"))
        assert all(account["id"] != private_account_id for account in admin_accounts)
    assert admin_session.delete(f"{BASE_URL}/api/accounts/{private_account_id}", timeout=15).status_code == 404

    assert user_session.delete(f"{BASE_URL}/api/accounts/{private_account_id}", timeout=15).status_code == 200


def test_user_cannot_update_profile_but_can_change_password():
    suffix = uuid.uuid4().hex[:8]
    email = f"profile-{suffix}@example.com"
    registration = requests.post(
        f"{BASE_URL}/api/auth/register",
        json={"name": "Perfil de teste", "email": email, "password": "initial123"},
        timeout=15,
    )
    assert registration.status_code == 200, registration.text

    session = requests.Session()
    session.headers.update({"Authorization": f"Bearer {registration.json()['token']}"})
    profile = session.put(
        f"{BASE_URL}/api/auth/profile",
        json={
            "name": "Nome Atualizado",
            "birth_date": "1990-11-30",
            "avatar": "data:image/png;base64,aGVsbG8=",
        },
        timeout=15,
    )
    assert profile.status_code == 403, profile.text

    changed = session.post(
        f"{BASE_URL}/api/auth/change-password",
        json={"current_password": "initial123", "new_password": "replacement123"},
        timeout=15,
    )
    assert changed.status_code == 200, changed.text
    new_login = requests.post(
        f"{BASE_URL}/api/auth/login",
        json={"email": email, "password": "replacement123"},
        timeout=15,
    )
    assert new_login.status_code == 200, new_login.text


def test_assistant_requires_authenticated_user():
    response = requests.post(
        f"{BASE_URL}/api/assistant/chat",
        json={"message": "Qual meu saldo atual?", "history": []},
        timeout=15,
    )
    assert response.status_code == 401, response.text