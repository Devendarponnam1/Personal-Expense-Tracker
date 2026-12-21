# MyBudget — Personal Expense Tracker

MyBudget is a real-time personal finance web app built with Flask. Create an account, record and organize expenses, set a monthly budget, and see your spending update across the dashboard. The interface is responsive and uses Indian rupees (INR).

## Screenshots

These examples use synthetic data.

### Create an account

![MyBudget sign-up screen](docs/screenshots/signup-example.png)

### Spending dashboard

![MyBudget dashboard with sample expenses, budget, charts, and AI assistant](docs/screenshots/dashboard-example.png)

## Features

- **Private accounts:** Register and sign in with securely hashed passwords; expense and budget data is scoped to the signed-in user.
- **Expense management:** Add, edit, delete, search, and export transactions as CSV.
- **Budget tracking:** Set a monthly budget and see remaining funds alongside spending totals.
- **Reports:** View spending for today, this month, or this year, including category totals and a seven-day chart.
- **Live dashboard:** Refreshes every five seconds so new transactions appear without reloading the page.
- **AI spending assistant:** Optional OpenAI integration for questions about your current-month spending. The app sends your question and recent transaction summary only after you submit a question.
- **Persistent storage:** SQLite for local development; PostgreSQL for deployment.

## Run locally

Requirements: Python 3.10 or later.

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
$env:SECRET_KEY = (python -c "import secrets; print(secrets.token_hex(32))")
python app.py
```

Open `http://127.0.0.1:5000` and create an account. By default, the app creates `instance/expense_tracker.db`; that local database is ignored by Git. Set `DATABASE_URL` to use PostgreSQL instead.

## Configure the AI assistant

The assistant is disabled until an OpenAI API key is configured on the server:

```powershell
$env:OPENAI_API_KEY = "your-key"
$env:OPENAI_MODEL = "gpt-4o-mini"
```

`OPENAI_MODEL` is optional. Never commit API keys. Copy `.env.example` for reference; the app reads process environment variables and does not load `.env` automatically.

## Deploy to Render

The included `render.yaml` describes the web service. Before deploying, create a persistent PostgreSQL database in Render and set its connection string as `DATABASE_URL` in the service environment. Render generates `SECRET_KEY`; set `OPENAI_API_KEY` there if you want the AI assistant enabled. The blueprint does not create a database automatically. SQLite is for local development and is not suitable for persistent storage on an ephemeral web host.

## Run tests

```powershell
python -m unittest discover -s tests -v
```

## Security note

Older public Git history contained database and email credentials. They have been rotated, but their old values may remain visible in earlier commits; history was not rewritten. Never add database credentials, mail credentials, Flask secret keys, or AI API keys to Git.
<<<<<<< devendarponnam1-canvas-extension
=======
