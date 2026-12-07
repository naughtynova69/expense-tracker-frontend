import { useCallback, useEffect, useState } from "react";
import { api, getToken, setToken } from "./api/client.js";
import AuthForm from "./components/AuthForm.jsx";
import SummaryPanel from "./components/SummaryPanel.jsx";
import ExpenseForm from "./components/ExpenseForm.jsx";
import ExpenseList from "./components/ExpenseList.jsx";

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const [month, setMonth] = useState(currentMonth());
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");

  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState("");
  const [editingExpense, setEditingExpense] = useState(null);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setExpenses([]);
    setSummary(null);
    setEditingExpense(null);
  }, []);

  // Restore session on page refresh if JWT exists
  useEffect(() => {
    async function restore() {
      if (!getToken()) {
        setCheckingSession(false);
        return;
      }
      try {
        const data = await api.me();
        setUser(data.user);
      } catch {
        setToken(null);
      } finally {
        setCheckingSession(false);
      }
    }
    restore();
  }, []);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoadingData(true);
    setError("");
    try {
      const [listData, summaryData] = await Promise.all([
        api.listExpenses({
          month: month || undefined,
          category: category || undefined,
          search: search.trim() || undefined,
        }),
        api.getSummary(month || undefined),
      ]);
      setExpenses(listData.expenses);
      setSummary(summaryData);
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setError(err.message);
    } finally {
      setLoadingData(false);
    }
  }, [user, month, category, search, logout]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDashboard();
    }, search ? 200 : 0);
    return () => clearTimeout(timer);
  }, [loadDashboard, search]);

  function handleAuthenticated(token, authedUser) {
    setToken(token);
    setUser(authedUser);
  }

  async function handleSaveExpense(payload, editingId) {
    if (editingId) {
      await api.updateExpense(editingId, payload);
      setEditingExpense(null);
    } else {
      await api.createExpense(payload);
    }
    await loadDashboard();
  }

  async function handleDeleteExpense(item) {
    const confirmed = window.confirm(`Delete "${item.title}" (₹${item.amount})?`);
    if (!confirmed) return;

    setError("");
    try {
      await api.deleteExpense(item.id);
      if (editingExpense?.id === item.id) setEditingExpense(null);
      await loadDashboard();
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setError(err.message);
    }
  }

  if (checkingSession) {
    return (
      <div className="auth-wrap">
        <div className="card" style={{ padding: "20px 28px", color: "var(--muted)" }}>
          Restoring session...
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthForm onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">₹</div>
          <div>
            <h1>Ledgerly</h1>
            <span>Personal Expense Tracker</span>
          </div>
        </div>

        <div className="user-bar">
          <span>
            Signed in as <strong>{user.name}</strong>
          </span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>
            Log out
          </button>
        </div>
      </header>

      {error && <div className="alert-error">{error}</div>}

      <SummaryPanel summary={summary} loading={loadingData && !summary} />

      <main className="dashboard-grid">
        <ExpenseForm
          editingExpense={editingExpense}
          onSave={handleSaveExpense}
          onCancelEdit={() => setEditingExpense(null)}
        />

        <ExpenseList
          expenses={expenses}
          loading={loadingData}
          month={month}
          category={category}
          search={search}
          editingId={editingExpense?.id ?? null}
          onMonthChange={setMonth}
          onCategoryChange={setCategory}
          onSearchChange={setSearch}
          onEdit={(item) => setEditingExpense(item)}
          onDelete={handleDeleteExpense}
        />
      </main>
    </div>
  );
}
