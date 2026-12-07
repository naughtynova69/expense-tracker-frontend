import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./Icons.jsx";
import MonthPicker from "./MonthPicker.jsx";
import {
  ALL_CATEGORIES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  formatGroupDate,
  formatMoney,
  formatMoneyCompact,
  getCategoryMeta,
  getInitials,
  splitMoneyParts,
} from "../utils/constants.js";

function groupByDate(transactions) {
  const groups = new Map();
  for (const tx of transactions) {
    const dateKey = String(tx.expense_date || "").slice(0, 10) || "unknown";
    if (!groups.has(dateKey)) {
      groups.set(dateKey, { dateKey, items: [], net: 0, expenseTotal: 0, incomeTotal: 0 });
    }
    const g = groups.get(dateKey);
    const amt = Number(tx.amount || 0);
    g.items.push(tx);
    if (tx.type === "income") {
      g.incomeTotal += amt;
      g.net += amt;
    } else {
      g.expenseTotal += amt;
      g.net -= amt;
    }
  }
  return Array.from(groups.values());
}

export default function HomeView({
  user,
  month,
  onMonthChange,
  summary,
  expenses,
  budgets = [],
  loading,
  currency,
  typeFilter,
  categoryFilter,
  search,
  onTypeFilterChange,
  onCategoryFilterChange,
  onSearchChange,
  onOpenAdd,
  onEditTransaction,
  onDeleteTransaction,
  onNavigate,
}) {
  const [showInsights, setShowInsights] = useState(false);
  const bellRef = useRef(null);

  useEffect(() => {
    if (!showInsights) return;
    function handleOutside(e) {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setShowInsights(false);
      }
    }
    function handleKey(e) {
      if (e.key === "Escape") setShowInsights(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [showInsights]);

  const balance = Number(summary?.balance ?? 0);
  const totalIncome = Number(summary?.totalIncome ?? 0);
  const totalExpenses = Number(summary?.total ?? 0);
  const balanceDelta = summary?.balanceDelta;
  const topExpenseCat = summary?.byCategory?.[0] ?? null;

  const balanceParts = splitMoneyParts(balance, currency);

  const savingsRate =
    totalIncome > 0 ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 100) : null;

  const overBudgets = useMemo(
    () =>
      budgets.filter(
        (b) => Number(b.limit_amount) > 0 && Number(b.spent_amount || 0) > Number(b.limit_amount)
      ),
    [budgets]
  );

  const insightHeadline = useMemo(() => {
    if (overBudgets.length > 0) {
      return `${overBudgets[0].category} budget exceeded — review spending`;
    }
    if (topExpenseCat && totalExpenses > 0) {
      const pct = Math.round((Number(topExpenseCat.total) / totalExpenses) * 100);
      return `${topExpenseCat.category} makes up ${pct}% of this month's expenses`;
    }
    if (savingsRate !== null && savingsRate > 0) {
      return `You're saving ${savingsRate}% of your income this month`;
    }
    return "Add income & expenses to unlock personalized insights";
  }, [overBudgets, topExpenseCat, totalExpenses, savingsRate]);

  const groupedTransactions = useMemo(() => groupByDate(expenses), [expenses]);

  const categoryOptions =
    typeFilter === "income"
      ? INCOME_CATEGORIES
      : typeFilter === "expense"
      ? EXPENSE_CATEGORIES
      : ALL_CATEGORIES;

  const hasDelta = balanceDelta !== null && balanceDelta !== undefined && Number.isFinite(Number(balanceDelta));
  const deltaNum = Number(balanceDelta || 0);

  return (
    <div className="home-layout">
      <div className="home-primary-col">
        {/* Lavender Gradient Hero Balance Card */}
        <section className="hero-card" aria-label="Account balance overview">
          <div className="hero-topbar">
            <button
              type="button"
              className="hero-avatar-btn"
              onClick={() => onNavigate("settings")}
              aria-label={`Account settings for ${user?.name || "user"}`}
            >
              <span className="hero-avatar">{getInitials(user?.name)}</span>
              <span className="hero-avatar-badge" aria-hidden="true">
                <Icon name="check" size={10} strokeWidth={3} />
              </span>
            </button>

            <MonthPicker month={month} onChange={onMonthChange} variant="hero" />

            <div className="hero-bell-wrap" ref={bellRef}>
              <button
                type="button"
                className="hero-icon-btn"
                onClick={() => setShowInsights((v) => !v)}
                aria-label="Toggle financial insights"
                aria-expanded={showInsights}
              >
                <Icon name="bell" size={19} />
                {(topExpenseCat || overBudgets.length > 0) && (
                  <span className="hero-bell-dot" aria-hidden="true" />
                )}
              </button>

              {showInsights && (
                <div className="insight-popover" role="dialog" aria-label="Quick insights">
                  <div className="insight-popover-head">
                    <strong>Quick Insights</strong>
                    <button
                      type="button"
                      className="btn-link-sm"
                      onClick={() => {
                        setShowInsights(false);
                        onNavigate("report");
                      }}
                    >
                      Open Report
                    </button>
                  </div>
                  <ul className="insight-list">
                    <li>
                      <span className="insight-dot dot-purple" />
                      <span>
                        {topExpenseCat
                          ? `Top spend: ${topExpenseCat.category} (${formatMoneyCompact(
                              topExpenseCat.total,
                              currency
                            )})`
                          : "No expenses logged this month yet."}
                      </span>
                    </li>
                    <li>
                      <span className="insight-dot dot-green" />
                      <span>
                        {savingsRate !== null
                          ? `Monthly savings rate: ${savingsRate}% (${formatMoneyCompact(
                              totalIncome - totalExpenses,
                              currency
                            )} net)`
                          : "Log your income to calculate savings rate."}
                      </span>
                    </li>
                    {overBudgets.length > 0 && (
                      <li>
                        <span className="insight-dot dot-coral" />
                        <span>
                          {overBudgets.length} budget{overBudgets.length > 1 ? "s" : ""} over limit (
                          {overBudgets.map((b) => b.category).join(", ")})
                        </span>
                      </li>
                    )}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <div className="hero-balance-block">
            <span className="hero-balance-label">Current Balance</span>
            {loading && !summary ? (
              <div className="skeleton skeleton-hero-amount" />
            ) : (
              <div className="hero-balance-value tabular-nums" data-testid="current-balance">
                <span>{balanceParts.main}</span>
                <span className="hero-balance-cents">{balanceParts.fraction}</span>
              </div>
            )}

            <div className="hero-delta-pill tabular-nums">
              {hasDelta && deltaNum !== 0
                ? `${deltaNum > 0 ? "+" : ""}${formatMoneyCompact(
                    Math.abs(deltaNum),
                    currency
                  )} vs last month`
                : `${summary?.count ?? 0} transaction${(summary?.count ?? 0) === 1 ? "" : "s"} this month`}
            </div>
          </div>
        </section>

        {/* Your Money Section */}
        <section className="section-block" aria-label="Income and expenses summary">
          <div className="section-head">
            <div className="section-title-group">
              <h2>Your Money</h2>
              <span
                className="info-icon-muted"
                title="Income and expenses recorded for the selected month"
              >
                <Icon name="info" size={15} />
              </span>
            </div>
            <button
              type="button"
              className="pill-action-btn"
              onClick={() => onNavigate("report")}
            >
              <span>Details</span>
              <Icon name="chevron-right" size={14} />
            </button>
          </div>

          <div className="money-cards-grid">
            <button
              type="button"
              className="money-card"
              onClick={() => onOpenAdd("income")}
              aria-label={`Income ${formatMoney(totalIncome, currency)}. Click to add income.`}
            >
              <div className="money-card-icon money-icon-blue">
                <Icon name="income-bag" size={19} />
              </div>
              <div className="money-card-meta">
                <span className="money-card-label">Income</span>
                {loading && !summary ? (
                  <div className="skeleton skeleton-money" />
                ) : (
                  <strong className="money-card-value tabular-nums" data-testid="summary-income">
                    {formatMoney(totalIncome, currency)}
                  </strong>
                )}
              </div>
            </button>

            <button
              type="button"
              className="money-card"
              onClick={() => onOpenAdd("expense")}
              aria-label={`Expenses ${formatMoney(totalExpenses, currency)}. Click to add expense.`}
            >
              <div className="money-card-icon money-icon-coral">
                <Icon name="expense-bag" size={19} />
              </div>
              <div className="money-card-meta">
                <span className="money-card-label">Expenses</span>
                {loading && !summary ? (
                  <div className="skeleton skeleton-money" />
                ) : (
                  <strong className="money-card-value tabular-nums" data-testid="summary-expenses">
                    {formatMoney(totalExpenses, currency)}
                  </strong>
                )}
              </div>
            </button>
          </div>
        </section>

        {/* Dark Glossy Insight Banner */}
        <button
          type="button"
          className="insight-banner"
          onClick={() => onNavigate("report")}
        >
          <div className="insight-banner-left">
            <span className="insight-sparkle">
              <Icon name="sparkles" size={18} />
            </span>
            <div className="insight-banner-text">
              <span className="insight-banner-title">Your insight is ready</span>
              <span className="insight-banner-sub">{insightHeadline}</span>
            </div>
          </div>
          <span className="insight-banner-cta">
            <span>View Report</span>
            <Icon name="chevron-right" size={15} />
          </span>
        </button>
      </div>

      {/* Transactions Column */}
      <section className="transactions-section" aria-label="Transactions list">
        <div className="section-head">
          <h2>Transactions</h2>
          <div className="tx-type-pills" role="tablist" aria-label="Filter transactions by type">
            {[
              { id: "", label: "All" },
              { id: "expense", label: "Expenses" },
              { id: "income", label: "Income" },
            ].map((tab) => (
              <button
                key={tab.id || "all"}
                type="button"
                role="tab"
                aria-selected={typeFilter === tab.id}
                className={`mini-pill ${typeFilter === tab.id ? "active" : ""}`}
                onClick={() => {
                  onTypeFilterChange(tab.id);
                  if (categoryFilter) onCategoryFilterChange("");
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category & Search Controls */}
        <div className="tx-filter-bar">
          <div className="search-input-wrap">
            <Icon name="search" size={16} className="search-icon" />
            <input
              type="search"
              aria-label="Search transactions"
              placeholder="Search title or notes..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>

          <select
            className="filter-select"
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => onCategoryFilterChange(e.target.value)}
          >
            <option value="">All Categories</option>
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {loading && expenses.length === 0 ? (
          <div className="tx-skeleton-list">
            {[1, 2, 3].map((i) => (
              <div key={i} className="tx-card skeleton-card">
                <div className="skeleton skeleton-tile" />
                <div style={{ flex: 1 }}>
                  <div className="skeleton skeleton-line-md" />
                  <div className="skeleton skeleton-line-sm" />
                </div>
                <div className="skeleton skeleton-line-xs" />
              </div>
            ))}
          </div>
        ) : groupedTransactions.length === 0 ? (
          <div className="empty-card">
            <div className="empty-icon-wrap">
              <Icon name="sparkles" size={24} />
            </div>
            <h3>No transactions found</h3>
            <p>
              {search || categoryFilter || typeFilter
                ? "Try clearing your filters or selecting another month."
                : "Start tracking your cashflow by adding your first income or expense."}
            </p>
            {search || categoryFilter || typeFilter ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  onSearchChange("");
                  onCategoryFilterChange("");
                  onTypeFilterChange("");
                }}
              >
                Reset Filters
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onOpenAdd("expense")}
              >
                <Icon name="plus" size={16} />
                <span>Add Transaction</span>
              </button>
            )}
          </div>
        ) : (
          <div className="tx-groups">
            {groupedTransactions.map((group) => (
              <div key={group.dateKey} className="tx-group">
                <div className="tx-group-header">
                  <span className="tx-group-date">{formatGroupDate(group.dateKey)}</span>
                  <span className="tx-group-total tabular-nums">
                    Total{" "}
                    <strong>
                      {formatMoneyCompact(group.expenseTotal || group.incomeTotal || Math.abs(group.net), currency)}
                    </strong>
                  </span>
                </div>

                <div className="tx-group-items">
                  {group.items.map((item) => {
                    const isIncome = item.type === "income";
                    const meta = getCategoryMeta(item.category);
                    return (
                      <article key={item.id} className="tx-card">
                        <div
                          className="cat-icon-tile"
                          style={{ background: meta.bg, color: meta.color }}
                        >
                          <Icon name={meta.icon} size={19} />
                        </div>

                        <div className="tx-card-body">
                          <div className="tx-card-title">{item.title}</div>
                          <div className="tx-card-meta">
                            <span
                              className="tx-cat-chip"
                              style={{ color: meta.color, background: meta.bg }}
                            >
                              {item.category}
                            </span>
                            {item.notes && (
                              <span className="tx-notes-preview">{item.notes}</span>
                            )}
                          </div>
                        </div>

                        <div className="tx-card-right">
                          <div
                            className={`tx-amount tabular-nums ${
                              isIncome ? "amount-income" : "amount-expense"
                            }`}
                          >
                            {isIncome ? "+" : ""}
                            {formatMoney(item.amount, currency)}
                          </div>

                          <div className="tx-row-actions">
                            <button
                              type="button"
                              className="row-icon-btn"
                              onClick={() => onEditTransaction(item)}
                              aria-label={`Edit ${item.title}`}
                              title="Edit"
                            >
                              <Icon name="edit" size={14} />
                            </button>
                            <button
                              type="button"
                              className="row-icon-btn row-icon-danger"
                              onClick={() => onDeleteTransaction(item)}
                              aria-label={`Delete ${item.title}`}
                              title="Delete"
                            >
                              <Icon name="trash" size={14} />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
