# Ledgerly — Expense Tracker Frontend

React + Vite frontend for the Full-Stack Expense Tracker, deployed independently from the Express + PostgreSQL backend API.

## Live Deployment
- **Live Frontend URL:** https://expense-tracker-frontend-three-taupe.vercel.app
- **Live Backend API URL:** https://expense-tracker-backend-6s18.onrender.com
- **Backend Repository:** https://github.com/naughtynova69/expense-tracker-backend

## Features
- **Responsive Fintech UI (Mobile & Desktop)**: Floating bottom navigation with elevated `+` FAB on mobile (`<= 860px`) and left navigation rail with balanced multi-column layouts on desktop (`> 860px`)
- **Home**: Lavender balance hero card with interactive month picker, quick insights bell popover, `Your Money` Income & Expenses summary cards, clickable insight banner, and date-grouped transactions with type/category/search filters, Edit, and Delete
- **Report**: `Expenses` / `Income` segmented toggle, pure SVG interactive **Donut** and **Bar** charts (zero external chart dependencies), and category breakdown cards with month-over-month (`vs last month`) deltas and progress bars
- **Plan (Goals & Budgets)**: Savings goals with striped progress bars, schedule status banners, and quick `+ Add Funds` increments, plus monthly category budgets with live PostgreSQL spend and SVG circular `%` gauges
- **Settings**: Account profile, persistent currency switcher (`INR ₹`, `USD $`, `EUR €`), live API & PostgreSQL health check (`/api/health`), RFC-4180 CSV export, and Log Out
- **Auth & CI/CD**: JWT Sign Up, Log In, and automatic session restore (`GET /api/auth/me`), environment-driven `VITE_API_URL`, and GitHub Actions CI (`.github/workflows/ci.yml`) running `npm ci` + `npm run build` on push/PR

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
