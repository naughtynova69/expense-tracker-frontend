import { useCallback, useEffect, useRef, useState } from "react";
import { api, getToken, setToken } from "./api/client.js";
import AuthForm from "./components/AuthForm.jsx";
import HomeView from "./components/HomeView.jsx";
import ReportView from "./components/ReportView.jsx";
import PlanView from "./components/PlanView.jsx";
import SettingsView from "./components/SettingsView.jsx";
import TransactionModal from "./components/TransactionModal.jsx";
import GoalModal from "./components/GoalModal.jsx";
import BudgetModal from "./components/BudgetModal.jsx";
import { Icon } from "./components/Icons.jsx";
import {
  CURRENCIES,
  CURRENCY_STORAGE_KEY,
  currentMonth,
  extractErrorMessage,
  formatMoney,
  getInitials,
  loadSavedCurrency,
} from "./utils/constants.js";

const NAV_ITEMS = [
  { id: "home", label: "Home", icon: "home", activeIcon: "home-filled" },
  { id: "report", label: "Report", icon: "report", activeIcon: "report" },
  { id: "plan", label: "Plan", icon: "plan", activeIcon: "plan" },
  { id: "settings", label: "Settings", icon: "settings", activeIcon: "settings" },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const [activeTab, setActiveTab] = useState("home");
  const [currency, setCurrency] = useState(loadSavedCurrency);
  const [month, setMonth] = useState(currentMonth);

  const [typeFilter, setTypeFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [search, setSearch] = useState("");

  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [goals, setGoals] = useState([]);
  const [budgets, setBudgets] = useState([]);

  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState("");

  // Modals
  const [txModal, setTxModal] = useState({ open: false, item: null, defaultType: "expense" });
  const [goalModal, setGoalModal] = useState({ open: false, item: null });
  const [budgetModal, setBudgetModal] = useState({ open: false, item: null });
  const [confirmState, setConfirmState] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Toast
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const notify = useCallback((message, tone = "success") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, tone });
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setExpenses([]);
    setSummary(null);
    setGoals([]);
    setBudgets([]);
    setError("");
    setActiveTab("home");
  }, []);

  function handleCurrencyChange(nextCode) {
    if (!CURRENCIES[nextCode]) return;
    setCurrency(nextCode);
    localStorage.setItem(CURRENCY_STORAGE_KEY, nextCode);
    notify(`Currency switched to ${nextCode} (${CURRENCIES[nextCode].symbol})`);
  }

  // Restore JWT session on reload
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

  const loadAllData = useCallback(async () => {
    if (!user) return;
    setLoadingData(true);
    setError("");
    try {
      const [listData, summaryData, goalsData, budgetsData] = await Promise.all([
        api.listExpenses({
          month: month || undefined,
          type: typeFilter || undefined,
          category: categoryFilter || undefined,
          search: search.trim() || undefined,
        }),
        api.getSummary(month || undefined),
        api.listGoals(),
        api.listBudgets(month || undefined),
      ]);

      setExpenses(listData.expenses || []);
      setSummary(summaryData);
      setGoals(goalsData.goals || (Array.isArray(goalsData) ? goalsData : []));
      setBudgets(budgetsData.budgets || (Array.isArray(budgetsData) ? budgetsData : []));
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setError(extractErrorMessage(err));
    } finally {
      setLoadingData(false);
    }
  }, [user, month, typeFilter, categoryFilter, search, logout]);

  useEffect(() => {
    const timer = setTimeout(
      () => {
        loadAllData();
      },
      search ? 220 : 0
    );
    return () => clearTimeout(timer);
  }, [loadAllData, search]);

  useEffect(() => {
    if (!confirmState) return;
    function handleKey(e) {
      if (e.key === "Escape" && !deleting) setConfirmState(null);
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [confirmState, deleting]);

  function handleAuthenticated(token, authedUser) {
    setToken(token);
    setUser(authedUser);
    setActiveTab("home");
  }

  async function handleSaveTransaction(payload, editingId) {
    if (editingId) {
      await api.updateExpense(editingId, payload);
      notify("Transaction updated");
    } else {
      await api.createExpense(payload);
      notify(payload.type === "income" ? "Income added" : "Expense added");
    }
    // If user created a transaction in another month, switch to that month so they see it immediately
    const txMonth = String(payload.expense_date || "").slice(0, 7);
    if (txMonth && /^\d{4}-\d{2}$/.test(txMonth) && txMonth !== month) {
      setMonth(txMonth);
    } else {
      await loadAllData();
    }
  }

  function requestDeleteTransaction(item) {
    setConfirmState({
      title: "Delete transaction?",
      description: `Remove "${item.title}" (${formatMoney(item.amount, currency)}) permanently?`,
      confirmLabel: "Delete",
      onConfirm: async () => {
        await api.deleteExpense(item.id);
        notify("Transaction deleted");
        await loadAllData();
      },
    });
  }

  async function handleSaveGoal(payload, editingId) {
    if (editingId) {
      await api.updateGoal(editingId, payload);
      notify("Goal updated");
    } else {
      await api.createGoal(payload);
      notify("Savings goal created");
    }
    await loadAllData();
  }

  async function handleAddGoalFunds(goal, delta) {
    const nextAmount = Number((Number(goal.current_amount || 0) + Number(delta)).toFixed(2));
    try {
      await api.updateGoal(goal.id, {
        title: goal.title,
        target_amount: Number(goal.target_amount),
        current_amount: nextAmount,
        target_date: goal.target_date ? String(goal.target_date).slice(0, 10) : null,
        icon: goal.icon || "target",
      });
      notify(`Added ${formatMoney(delta, currency)} to ${goal.title}`);
      await loadAllData();
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      notify(extractErrorMessage(err), "error");
    }
  }

  function requestDeleteGoal(goal) {
    setConfirmState({
      title: "Delete savings goal?",
      description: `Remove "${goal.title}" permanently from your plan?`,
      confirmLabel: "Delete Goal",
      onConfirm: async () => {
        await api.deleteGoal(goal.id);
        notify("Goal deleted");
        await loadAllData();
      },
    });
  }

  async function handleSaveBudget(payload, editingId) {
    if (editingId) {
      await api.updateBudget(editingId, payload);
      notify("Budget updated");
    } else {
      await api.saveBudget(payload);
      notify(`Budget saved for ${payload.category}`);
    }
    await loadAllData();
  }

  function requestDeleteBudget(budget) {
    setConfirmState({
      title: "Delete monthly budget?",
      description: `Remove the ${budget.category} budget (${formatMoney(
        budget.limit_amount,
        currency
      )}/month)?`,
      confirmLabel: "Delete Budget",
      onConfirm: async () => {
        await api.deleteBudget(budget.id);
        notify("Budget removed");
        await loadAllData();
      },
    });
  }

  async function executeConfirm() {
    if (!confirmState) return;
    setDeleting(true);
    try {
      await confirmState.onConfirm();
      setConfirmState(null);
    } catch (err) {
      if (err.status === 401) {
        logout();
        return;
      }
      setError(extractErrorMessage(err));
      setConfirmState(null);
    } finally {
      setDeleting(false);
    }
  }

  if (checkingSession) {
    return (
      <div className="session-loader">
        <div className="session-loader-card">
          <div className="brand-badge-purple">
            <Icon name="sparkles" size={20} />
          </div>
          <span>Restoring your Expense Tracker workspace...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthForm onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="app-frame">
      {/* Desktop Left Navigation Rail */}
      <aside className="desktop-sidebar" aria-label="Primary navigation">
        <div className="sidebar-top">
          <div className="sidebar-brand">
            <div className="brand-badge-purple">
              <Icon name="sparkles" size={19} />
            </div>
            <div>
              <strong>Expense Tracker</strong>
              <span>Personal Finance</span>
            </div>
          </div>

          <button
            type="button"
            className="sidebar-add-btn"
            onClick={() => setTxModal({ open: true, item: null, defaultType: "expense" })}
          >
            <Icon name="plus" size={18} strokeWidth={2.4} />
            <span>Add Transaction</span>
          </button>

          <nav className="sidebar-nav" aria-label="Views">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`sidebar-nav-item ${active ? "active" : ""}`}
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon name={active ? item.activeIcon : item.icon} size={19} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-user-card"
            onClick={() => setActiveTab("settings")}
          >
            <span className="sidebar-user-avatar">{getInitials(user.name)}</span>
            <div className="sidebar-user-info">
              <strong>{user.name}</strong>
              <span>
                {currency} ({CURRENCIES[currency]?.symbol})
              </span>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className={`app-main ${activeTab === "home" ? "app-main-home" : ""}`}>
        {error && (
          <div className="global-error-banner" role="alert">
            <div className="global-error-left">
              <Icon name="alert" size={17} />
              <span>{error}</span>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={loadAllData}
            >
              Retry
            </button>
          </div>
        )}

        {activeTab === "home" && (
          <HomeView
            user={user}
            month={month}
            onMonthChange={setMonth}
            summary={summary}
            expenses={expenses}
            budgets={budgets}
            loading={loadingData}
            currency={currency}
            typeFilter={typeFilter}
            categoryFilter={categoryFilter}
            search={search}
            onTypeFilterChange={setTypeFilter}
            onCategoryFilterChange={setCategoryFilter}
            onSearchChange={setSearch}
            onOpenAdd={(defaultType = "expense") =>
              setTxModal({ open: true, item: null, defaultType })
            }
            onEditTransaction={(item) =>
              setTxModal({ open: true, item, defaultType: item.type || "expense" })
            }
            onDeleteTransaction={requestDeleteTransaction}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === "report" && (
          <ReportView
            month={month}
            onMonthChange={setMonth}
            summary={summary}
            loading={loadingData}
            currency={currency}
            onNavigate={setActiveTab}
            onOpenAdd={(defaultType = "expense") =>
              setTxModal({ open: true, item: null, defaultType })
            }
          />
        )}

        {activeTab === "plan" && (
          <PlanView
            month={month}
            onMonthChange={setMonth}
            goals={goals}
            budgets={budgets}
            loading={loadingData}
            currency={currency}
            onNavigate={setActiveTab}
            onOpenAddGoal={() => setGoalModal({ open: true, item: null })}
            onEditGoal={(goal) => setGoalModal({ open: true, item: goal })}
            onDeleteGoal={requestDeleteGoal}
            onAddGoalFunds={handleAddGoalFunds}
            onOpenAddBudget={() => setBudgetModal({ open: true, item: null })}
            onEditBudget={(budget) => setBudgetModal({ open: true, item: budget })}
            onDeleteBudget={requestDeleteBudget}
          />
        )}

        {activeTab === "settings" && (
          <SettingsView
            user={user}
            month={month}
            currency={currency}
            onCurrencyChange={handleCurrencyChange}
            onLogout={logout}
            onNavigate={setActiveTab}
            onNotify={notify}
          />
        )}
      </main>

      {/* Mobile Floating Bottom Navigation Bar */}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <button
          type="button"
          className={`mobile-nav-item ${activeTab === "home" ? "active" : ""}`}
          onClick={() => setActiveTab("home")}
          aria-current={activeTab === "home" ? "page" : undefined}
        >
          <Icon name={activeTab === "home" ? "home-filled" : "home"} size={21} />
          <span>Home</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-item ${activeTab === "report" ? "active" : ""}`}
          onClick={() => setActiveTab("report")}
          aria-current={activeTab === "report" ? "page" : undefined}
        >
          <Icon name="report" size={21} />
          <span>Report</span>
        </button>

        <div className="mobile-fab-slot">
          <button
            type="button"
            className="mobile-fab-btn"
            onClick={() => setTxModal({ open: true, item: null, defaultType: "expense" })}
            aria-label="Add transaction"
          >
            <Icon name="plus" size={26} strokeWidth={2.3} />
          </button>
        </div>

        <button
          type="button"
          className={`mobile-nav-item ${activeTab === "plan" ? "active" : ""}`}
          onClick={() => setActiveTab("plan")}
          aria-current={activeTab === "plan" ? "page" : undefined}
        >
          <Icon name="plan" size={21} />
          <span>Plan</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-item ${activeTab === "settings" ? "active" : ""}`}
          onClick={() => setActiveTab("settings")}
          aria-current={activeTab === "settings" ? "page" : undefined}
        >
          <Icon name="settings" size={21} />
          <span>Settings</span>
        </button>
      </nav>

      {/* Modals */}
      <TransactionModal
        open={txModal.open}
        editingItem={txModal.item}
        defaultType={txModal.defaultType}
        currency={currency}
        onClose={() => setTxModal({ open: false, item: null, defaultType: "expense" })}
        onSave={handleSaveTransaction}
      />

      <GoalModal
        open={goalModal.open}
        editingGoal={goalModal.item}
        currency={currency}
        onClose={() => setGoalModal({ open: false, item: null })}
        onSave={handleSaveGoal}
      />

      <BudgetModal
        open={budgetModal.open}
        editingBudget={budgetModal.item}
        currency={currency}
        onClose={() => setBudgetModal({ open: false, item: null })}
        onSave={handleSaveBudget}
      />

      {confirmState && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) setConfirmState(null);
          }}
        >
          <div
            className="modal-sheet modal-sheet-sm"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
          >
            <h2 id="confirm-dialog-title" className="confirm-title">
              {confirmState.title}
            </h2>
            <p className="confirm-desc">{confirmState.description}</p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmState(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={executeConfirm}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : confirmState.confirmLabel || "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          className={`toast toast-${toast.tone}`}
          role="status"
          aria-live="polite"
        >
          <Icon name={toast.tone === "error" ? "alert" : "check"} size={15} />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
