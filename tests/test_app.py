import json
import os
import unittest
from datetime import datetime
from unittest.mock import Mock, patch

from app import create_app, db


class ExpenseTrackerTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app(
            {
                "TESTING": True,
                "SECRET_KEY": "test-key",
                "SQLALCHEMY_DATABASE_URI": "sqlite://",
                "SQLALCHEMY_ENGINE_OPTIONS": {},
            }
        )
        self.client = self.app.test_client()
        self.register("jordan")
        self.token = self.csrf_token()

    def tearDown(self):
        with self.app.app_context():
            db.session.remove()
            db.drop_all()

    def csrf_token(self):
        with self.client.session_transaction() as session:
            return session["csrf_token"]

    def headers(self):
        return {"X-CSRF-Token": self.token}

    def register(self, username):
        response = self.client.get("/register")
        self.assertEqual(response.status_code, 200)
        with self.client.session_transaction() as session:
            token = session["csrf_token"]
        return self.client.post(
            "/register",
            data={
                "csrf_token": token,
                "username": username,
                "email": username + "@example.test",
                "password": "a-strong-password",
            },
        )

    def test_registration_password_hash_and_authenticated_dashboard(self):
        with self.app.app_context():
            from app import User

            user = User.query.filter_by(username="jordan").one()
            self.assertNotEqual(user.password_hash, "a-strong-password")
        response = self.client.get("/dashboard")
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"Live updates on", response.data)

    def test_expense_crud_budget_and_dashboard_are_persistent(self):
        response = self.client.post(
            "/api/expenses",
            headers=self.headers(),
            json={
                "name": "Market",
                "amount": "450.50",
                "category": "Food",
                "payment_mode": "Cash",
                "spent_at": datetime.now().replace(second=0, microsecond=0).isoformat(),
            },
        )
        self.assertEqual(response.status_code, 201)
        expense_id = response.json["expense"]["id"]

        dashboard = self.client.get("/api/dashboard?period=month")
        self.assertEqual(dashboard.status_code, 200)
        self.assertEqual(dashboard.json["spent"], 450.5)
        self.assertEqual(dashboard.json["expense_count"], 1)

        updated = self.client.put(
            f"/api/expenses/{expense_id}",
            headers=self.headers(),
            json={
                "name": "Weekly market",
                "amount": 500,
                "category": "Food",
                "payment_mode": "Debit card",
                "spent_at": datetime.now().replace(second=0, microsecond=0).isoformat(),
            },
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.json["expense"]["name"], "Weekly market")

        budget = self.client.put(
            "/api/budget",
            headers=self.headers(),
            json={"monthly_budget": 25000},
        )
        self.assertEqual(budget.status_code, 200)
        self.assertEqual(budget.json["monthly_budget"], 25000)

        exported = self.client.get("/api/export.csv")
        self.assertEqual(exported.status_code, 200)
        self.assertIn(b"Weekly market", exported.data)

        deleted = self.client.delete(f"/api/expenses/{expense_id}", headers=self.headers())
        self.assertEqual(deleted.status_code, 200)
        self.assertEqual(self.client.get("/api/expenses").json["expenses"], [])

    def test_expenses_are_private_between_accounts(self):
        response = self.client.post(
            "/api/expenses",
            headers=self.headers(),
            json={
                "name": "Private",
                "amount": 80,
                "category": "Other",
                "payment_mode": "Cash",
            },
        )
        expense_id = response.json["expense"]["id"]
        self.client.post("/logout", headers=self.headers())
        self.register("casey")
        self.token = self.csrf_token()
        self.assertEqual(self.client.get("/api/expenses").json["expenses"], [])
        self.assertEqual(
            self.client.delete(f"/api/expenses/{expense_id}", headers=self.headers()).status_code,
            404,
        )

    def test_rejects_invalid_expense_and_missing_csrf(self):
        invalid = self.client.post(
            "/api/expenses",
            headers=self.headers(),
            json={"name": "Invalid", "amount": -2, "category": "Food", "payment_mode": "Cash"},
        )
        self.assertEqual(invalid.status_code, 400)
        missing_csrf = self.client.post("/api/expenses", json={"name": "No token"})
        self.assertEqual(missing_csrf.status_code, 400)

    def test_requires_authentication_for_api(self):
        self.client.post("/logout", headers=self.headers())
        response = self.client.get("/api/dashboard")
        self.assertEqual(response.status_code, 401)

    def test_ai_requires_a_server_key_and_calls_provider_only_on_request(self):
        with patch.dict(os.environ, {"OPENAI_API_KEY": ""}):
            disabled = self.client.post(
                "/api/assistant",
                headers=self.headers(),
                json={"question": "How am I doing?"},
            )
        self.assertEqual(disabled.status_code, 503)

        self.client.post(
            "/api/expenses",
            headers=self.headers(),
            json={
                "name": "Groceries",
                "amount": 1250,
                "category": "Food",
                "payment_mode": "Cash",
                "spent_at": datetime.now().replace(second=0, microsecond=0).isoformat(),
            },
        )
        provider_response = Mock()
        provider_response.read.return_value = json.dumps(
            {"choices": [{"message": {"content": "Food is your largest recorded category."}}]}
        ).encode()
        with patch.dict(os.environ, {"OPENAI_API_KEY": "test-key"}):
            with patch("app.urllib.request.urlopen") as urlopen:
                urlopen.return_value.__enter__.return_value = provider_response
                result = self.client.post(
                    "/api/assistant",
                    headers=self.headers(),
                    json={"question": "Which category is largest?"},
                )
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json["answer"], "Food is your largest recorded category.")
        request_payload = json.loads(urlopen.call_args.args[0].data)
        self.assertIn("Which category is largest?", request_payload["messages"][1]["content"])
        self.assertEqual(urlopen.call_count, 1)


if __name__ == "__main__":
    unittest.main()
