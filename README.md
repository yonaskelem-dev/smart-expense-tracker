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

## Deploy with Vercel and Neon

The frontend and backend are deployed as separate Vercel projects. This keeps
the Vite build settings and the FastAPI Python runtime in their own roots.

### 1. Create a Neon PostgreSQL database

1. Create an account at Neon and create a project.
2. Create or select a database (the normal default is `neondb`).
3. Open the database connection details and copy the pooled or direct
   PostgreSQL connection string.
4. Convert the URL scheme from `postgresql://` to
   `postgresql+psycopg://` so SQLAlchemy uses the installed Psycopg driver.
5. Add `sslmode=require` if Neon did not include it in the copied URL.

Example shape:

```text
postgresql+psycopg://USER:PASSWORD@HOST/neondb?sslmode=require
```

Never paste this string into README files, screenshots, source code, or Git
commits. Save it only in `backend/.env` locally and in Vercel environment
settings for the backend project.

### 2. Prepare local backend environment

From the repository root:

```powershell
cd backend
Copy-Item .env.example .env
```

Set `backend/.env` like this:

```dotenv
DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST/neondb?sslmode=require
SECRET_KEY=<generate-a-long-random-private-value>
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
FRONTEND_ORIGIN=https://your-frontend-project.vercel.app
GEMINI_API_KEY=<optional-gemini-api-key>
GEMINI_MODEL=gemini-3.5-flash-lite
```

Generate a suitable secret in PowerShell:

```powershell
-join ((1..64) | ForEach-Object { [char](Get-Random -Minimum 33 -Maximum 126) })
```

Apply migrations to Neon before deploying:

```powershell
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
alembic upgrade head
```

Both `.env` and `backend/.env` are ignored by Git. Keep only
`backend/.env.example` committed.

### 3. Deploy the backend Vercel project

1. Push the repository to GitHub.
2. In Vercel, choose **Add New > Project** and import the repository.
3. Set **Root Directory** to `backend`.
4. Keep the framework preset as **Other** if Vercel does not detect FastAPI.
5. Open **Environment Variables** and add:

| Name | Value |
| --- | --- |
| `DATABASE_URL` | Neon PostgreSQL URL using `postgresql+psycopg://` |
| `SECRET_KEY` | The private random secret used for JWT signing |
| `ALGORITHM` | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` |
| `FRONTEND_ORIGIN` | `https://your-frontend-project.vercel.app` |
| `GEMINI_API_KEY` | Optional Gemini key; required only for Gemini replies |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` |

6. Enable variables for Production and, if needed, Preview.
7. Deploy the project.
8. Confirm `https://your-backend-project.vercel.app/` returns the running API
   message and `/docs` opens Swagger.

Set `FRONTEND_ORIGIN` only after the frontend URL exists. Redeploy the backend
after changing CORS settings.

### 4. Deploy the frontend Vercel project

1. Create another Vercel project from the same GitHub repository.
2. Set **Root Directory** to `frontend`.
3. Select the **Vite** framework preset.
4. Confirm the build command is `npm run build`.
5. Confirm the output directory is `dist`.
   The frontend's `vercel.json` rewrites direct route requests to `index.html`
   so React Router can handle refreshed and directly opened pages.
6. Add this frontend environment variable:

| Name | Value |
| --- | --- |
| `VITE_API_URL` | `https://your-backend-project.vercel.app/api/v1` |

7. Deploy the frontend project.
8. Copy the final frontend URL, for example
   `https://smart-expense-tracker.vercel.app`.

Frontend variables are embedded into the browser bundle and are therefore
public. Never put `DATABASE_URL`, `SECRET_KEY`, or `GEMINI_API_KEY` in a
`VITE_*` variable or in `frontend/.env`.

### 5. Add the frontend URL to the backend

1. Open the backend Vercel project settings.
2. Update `FRONTEND_ORIGIN` to the exact deployed frontend origin, with no
   trailing `/api/v1` path.
3. Redeploy the backend project.

Also redeploy the frontend if `VITE_API_URL` is changed.

### 6. Verify the deployment

Use a browser or PowerShell:

```powershell
Invoke-RestMethod "https://your-backend-project.vercel.app/"
Invoke-RestMethod "https://your-backend-project.vercel.app/docs"
```

Then open the frontend URL, register a user, create a group, add an expense,
and verify that API calls work from browser developer tools.

you can see the project here: https://smart-expense-tracker-gray-eight.vercel.app/