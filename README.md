# Ledgerly — Expense Tracker Frontend

React + Vite frontend for the Full-Stack Expense Tracker, deployed independently from the Express + PostgreSQL backend API.

## Live Deployment
- **Live Frontend URL:** `https://<your-vercel-app>.vercel.app` *(update after Vercel deploy)*
- **Live Backend API URL:** `https://<your-render-service>.onrender.com` *(update after Render deploy)*
- **Backend Repository:** https://github.com/naughtynova69/expense-tracker-backend

## Features
- JWT Sign Up, Log In, and automatic session restore (`GET /api/auth/me`)
- Add, Edit, and Delete expenses with instant validation and error feedback
- Filter expenses by **Month**, **Category**, and keyword **Search**
- Real-time **Monthly Total**, transaction average, and per-category breakdown bars
- Environment-driven API URL via `VITE_API_URL`

## Local Setup

```bash
git clone <your-frontend-repo-url>
cd expense-tracker-frontend
npm install
cp .env.example .env
```

Set `.env`:
```env
VITE_API_URL=http://localhost:5000
```

Start the dev server:
```bash
npm run dev
```

Build for production:
```bash
npm run build
```

## Deploying on Vercel
1. Push this repo to GitHub.
2. In **Vercel Dashboard**, click **Add New → Project** and import this repository.
3. Vercel auto-detects **Vite** (`npm run build`, output directory `dist`).
4. Add Environment Variable:
   - `VITE_API_URL=https://<your-render-service>.onrender.com` *(no trailing slash)*
5. Deploy, then copy your live `https://<your-vercel-app>.vercel.app` URL into your Render backend's `CORS_ORIGIN` environment variable and redeploy the backend if needed.
