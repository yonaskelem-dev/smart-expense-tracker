# Smart Expense Tracker

Smart Expense Tracker helps people manage shared expenses, split bills, and
settle balances in groups. It includes a Gemini-powered assistant for questions
about your expenses and balances.

## Features

- Register and sign in to a personal account.
- Create groups, invite members, and manage shared expenses.
- Split expenses equally, by exact amounts, or by percentages.
- Review group balances and record settlements.
- Ask the AI Assistant about your groups, balances, and recent expenses.

## Tech stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Backend:** Python, FastAPI, SQLAlchemy, Alembic
- **Database:** PostgreSQL
- **AI assistant:** Google Gemini API

## Requirements

- Python 3.10 or later
- Node.js and npm
- A PostgreSQL database
- A Gemini API key to use AI-generated assistant replies

## Local setup

### 1. Configure and run the backend

In PowerShell, from the project root:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `backend/.env` and set `DATABASE_URL` to your PostgreSQL connection
string and `SECRET_KEY` to a secure, private value. To enable Gemini replies,
set `GEMINI_API_KEY` to your Gemini API key. The default model is
`gemini-3.5-flash-lite`.

Apply database migrations and start the API:

```powershell
alembic upgrade head
uvicorn app.main:app --reload
```

The API runs at `http://localhost:8000`. Interactive API documentation is
available at `http://localhost:8000/docs`.

### 2. Run the frontend

Open a second PowerShell terminal from the project root:

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (by default, `http://localhost:5173`). The
Vite development server proxies `/api` requests to the local backend.

## Frontend checks

From `frontend/`, run:

```powershell
npm run build
npm run lint
```

## Environment variables

Backend settings are read from `backend/.env`:

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `SECRET_KEY` | Yes | Private signing key used by the backend |
| `ALGORITHM` | No | JWT signing algorithm; defaults to `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | No | Token lifetime in minutes; defaults to `60` |
| `FRONTEND_ORIGIN` | No | Frontend origin; defaults to `http://localhost:5173` |
| `GEMINI_API_KEY` | For AI replies | Gemini API key |
| `GEMINI_MODEL` | No | Gemini model; defaults to `gemini-3.5-flash-lite` |

Never commit `.env` files, API keys, database credentials, or production
secrets. The AI Assistant sends the authenticated user's relevant group,
balance, and recent-expense context to the Gemini API to answer questions.
