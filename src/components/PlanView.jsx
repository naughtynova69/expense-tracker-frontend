import { useState } from "react";
import { Icon } from "./Icons.jsx";
import MonthPicker from "./MonthPicker.jsx";
import { CircularProgressRing } from "./Charts.jsx";
import {
  formatMoney,
  formatMoneyCompact,
  formatShortDate,
  getCategoryMeta,
  getGoalIconMeta,
} from "../utils/constants.js";

function computeGoalStatus(goal) {
  const current = Number(goal.current_amount || 0);
  const target = Number(goal.target_amount || 1);
  const pct = Math.min(100, Math.round((current / target) * 100));

  if (current >= target) {
    return {
      tone: "success",
      text: "Goal reached! Congratulations on hitting your target.",
      pct: 100,
    };
  }

  if (goal.target_date) {
    const now = new Date();
    const created = goal.created_at ? new Date(goal.created_at) : new Date(now.getTime() - 86400000 * 30);
    const due = new Date(`${String(goal.target_date).slice(0, 10)}T23:59:59`);
    if (now > due) {
      return {
        tone: "danger",
        text: `Past target date (${formatShortDate(goal.target_date)}) — add funds to catch up.`,
        pct,
      };
    }
    const totalSpan = Math.max(1, due.getTime() - created.getTime());
    const elapsed = Math.max(0, now.getTime() - created.getTime());
    const expectedPct = Math.min(100, Math.round((elapsed / totalSpan) * 100));
    const behindBy = expectedPct - pct;
    if (behindBy >= 10) {
      return {
        tone: "danger",
        text: `You're ${behindBy}% behind schedule and off target.`,
        pct,
      };
    }
    return {
      tone: "success",
      text: `On track for ${formatShortDate(goal.target_date)} — keep going!`,
      pct,
    };
  }

  return {
    tone: "info",
    text: `${pct}% saved so far. Add a quick contribution anytime.`,
    pct,
  };
}

export default function PlanView({
  month,
  onMonthChange,
  goals = [],
  budgets = [],
  loading,
  currency,
  onNavigate,
  onOpenAddGoal,
  onEditGoal,
  onDeleteGoal,
  onAddGoalFunds,
  onOpenAddBudget,
  onEditBudget,
  onDeleteBudget,
}) {
  const [fundingGoalId, setFundingGoalId] = useState(null);
  const [fundAmount, setFundAmount] = useState("");
  const [fundingBusy, setFundingBusy] = useState(false);

  async function submitFunds(goal, deltaValue) {
    const delta = Number(deltaValue);
    if (!Number.isFinite(delta) || delta <= 0) return;
    setFundingBusy(true);
    try {
      await onAddGoalFunds(goal, delta);
      setFundingGoalId(null);
      setFundAmount("");
    } finally {
      setFundingBusy(false);
    }
  }

  return (
    <div className="page-container">
      <header className="view-header">
        <div className="view-header-left">
          <button
            type="button"
            className="mobile-back-btn"
            onClick={() => onNavigate("home")}
            aria-label="Back to Home"
          >
            <Icon name="arrow-left" size={20} />
          </button>
          <h1 className="view-title">My Plan</h1>
        </div>

        <div className="plan-header-actions">
          <MonthPicker month={month} onChange={onMonthChange} variant="light" />
          <button
            type="button"
            className="circle-dark-btn"
            onClick={onOpenAddGoal}
            aria-label="Add savings goal"
            title="New Savings Goal"
          >
            <Icon name="plus" size={18} />
          </button>
        </div>
      </header>

      <div className="plan-grid">
        {/* Goals Section */}
        <section className="plan-section" aria-label="Savings goals">
          <div className="section-head">
            <h2>Goals</h2>
            <button
              type="button"
              className="btn-soft-purple"
              onClick={onOpenAddGoal}
            >
              <Icon name="plus" size={15} />
              <span>Add Goal</span>
            </button>
          </div>

          {loading && goals.length === 0 ? (
            <div className="surface-card">
              <div className="skeleton skeleton-line-md" />
              <div className="skeleton skeleton-money" style={{ marginTop: 12 }} />
              <div className="skeleton skeleton-bar" style={{ marginTop: 16 }} />
            </div>
          ) : goals.length === 0 ? (
            <div className="empty-card">
              <div className="empty-icon-wrap">
                <Icon name="plan" size={24} />
              </div>
              <h3>No savings goals yet</h3>
              <p>Create a savings target for a trip, emergency fund, or big purchase.</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={onOpenAddGoal}
              >
                <Icon name="plus" size={16} />
                <span>Create First Goal</span>
              </button>
            </div>
          ) : (
            <div className="goals-list">
              {goals.map((goal) => {
                const current = Number(goal.current_amount || 0);
                const target = Number(goal.target_amount || 1);
                const remaining = Math.max(0, target - current);
                const status = computeGoalStatus(goal);
                const iconMeta = getGoalIconMeta(goal.icon);
                const isFunding = fundingGoalId === goal.id;

                return (
                  <article key={goal.id} className="goal-card">
                    <div className="goal-card-inner">
                      <div className="goal-card-head">
                        <div className="goal-title-wrap">
                          <div
                            className="cat-icon-tile"
                            style={{ background: iconMeta.bg, color: iconMeta.color }}
                          >
                            <Icon
                              name={iconMeta.id === "home" ? "home-goal" : iconMeta.id}
                              size={19}
                            />
                          </div>
                          <div>
                            <h3 className="goal-title">{goal.title}</h3>
                            <span className="goal-sub">
                              {goal.target_date
                                ? `Target ${formatShortDate(goal.target_date)}`
                                : "Flexible timeline"}
                            </span>
                          </div>
                        </div>

                        <div className="goal-actions">
                          <button
                            type="button"
                            className="btn-chip-accent"
                            onClick={() => {
                              setFundingGoalId(isFunding ? null : goal.id);
                              setFundAmount("");
                            }}
                          >
                            + Add Funds
                          </button>
                          <button
                            type="button"
                            className="row-icon-btn"
                            onClick={() => onEditGoal(goal)}
                            aria-label={`Edit goal ${goal.title}`}
                            title="Edit goal"
                          >
                            <Icon name="edit" size={14} />
                          </button>
                          <button
                            type="button"
                            className="row-icon-btn row-icon-danger"
                            onClick={() => onDeleteGoal(goal)}
                            aria-label={`Delete goal ${goal.title}`}
                            title="Delete goal"
                          >
                            <Icon name="trash" size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="goal-amounts tabular-nums">
                        <strong className="goal-current">
                          {formatMoney(current, currency)}
                        </strong>
                        <span className="goal-target">
                          Out of {formatMoney(target, currency)}
                        </span>
                      </div>

                      {/* Striped progress bar matching reference */}
                      <div className="goal-progress-wrap">
                        <div
                          className="goal-progress-track"
                          role="progressbar"
                          aria-valuenow={status.pct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${goal.title} progress`}
                        >
                          <div className="goal-progress-striped" />
                          <div
                            className={`goal-progress-fill tone-${status.tone}`}
                            style={{ width: `${status.pct}%` }}
                          />
                          <div
                            className={`goal-progress-knob tone-${status.tone}`}
                            style={{ left: `calc(${status.pct}% - 7px)` }}
                          />
                        </div>

                        <div className="goal-progress-meta tabular-nums">
                          <span>Your Progress ({status.pct}%)</span>
                          <strong>
                            {remaining > 0
                              ? `${formatMoneyCompact(remaining, currency)} Left`
                              : "Completed"}
                          </strong>
                        </div>
                      </div>

                      {isFunding && (
                        <div className="goal-fund-drawer">
                          <div className="quick-fund-chips">
                            {[500, 1000, 2500].map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                className="quick-chip"
                                disabled={fundingBusy}
                                onClick={() => submitFunds(goal, preset)}
                              >
                                +{formatMoneyCompact(preset, currency)}
                              </button>
                            ))}
                          </div>
                          <form
                            className="goal-fund-form"
                            onSubmit={(e) => {
                              e.preventDefault();
                              submitFunds(goal, fundAmount);
                            }}
                          >
                            <input
                              type="number"
                              inputMode="decimal"
                              step="0.01"
                              min="0.01"
                              placeholder="Custom amount"
                              aria-label="Contribution amount"
                              value={fundAmount}
                              onChange={(e) => setFundAmount(e.target.value)}
                              required
                            />
                            <button
                              type="submit"
                              className="btn btn-primary btn-sm"
                              disabled={fundingBusy}
                            >
                              {fundingBusy ? "Adding..." : "Add"}
                            </button>
                          </form>
                        </div>
                      )}
                    </div>

                    <div className={`goal-status-banner banner-${status.tone}`}>
                      <Icon
                        name={status.tone === "success" ? "check" : "alert"}
                        size={15}
                      />
                      <span>{status.text}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Budgets Section */}
        <section className="plan-section" aria-label="Monthly budgets">
          <div className="section-head">
            <h2>Budgets</h2>
            <button
              type="button"
              className="btn-soft-purple"
              onClick={onOpenAddBudget}
            >
              <Icon name="plus" size={15} />
              <span>Set Budget</span>
            </button>
          </div>

          {loading && budgets.length === 0 ? (
            <div className="budgets-list">
              {[1, 2].map((i) => (
                <div key={i} className="budget-card skeleton-card">
                  <div className="skeleton skeleton-tile" />
                  <div style={{ flex: 1 }}>
                    <div className="skeleton skeleton-line-md" />
                    <div className="skeleton skeleton-line-sm" />
                  </div>
                  <div className="skeleton skeleton-ring" />
                </div>
              ))}
            </div>
          ) : budgets.length === 0 ? (
            <div className="empty-card">
              <div className="empty-icon-wrap">
                <Icon name="donut-chart" size={24} />
              </div>
              <h3>No monthly budgets set</h3>
              <p>Set category spending limits to monitor your monthly expenses live.</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={onOpenAddBudget}
              >
                <Icon name="plus" size={16} />
                <span>Set First Budget</span>
              </button>
            </div>
          ) : (
            <div className="budgets-list">
              {budgets.map((budget) => {
                const spent = Number(budget.spent_amount || 0);
                const limit = Number(budget.limit_amount || 1);
                const pct = limit > 0 ? (spent / limit) * 100 : 0;
                const meta = getCategoryMeta(budget.category);
                const isOver = spent > limit;

                return (
                  <article key={budget.id} className="budget-card">
                    <div
                      className="cat-icon-tile"
                      style={{ background: meta.bg, color: meta.color }}
                    >
                      <Icon name={meta.icon} size={19} />
                    </div>

                    <div className="budget-info">
                      <div className="budget-title-row">
                        <h3>{budget.category}</h3>
                        {isOver && <span className="over-budget-tag">Over limit</span>}
                      </div>
                      <p className="budget-amounts tabular-nums">
                        <strong>{formatMoneyCompact(spent, currency)}</strong>{" "}
                        <span>of {formatMoneyCompact(limit, currency)}</span>
                      </p>
                      <div className="budget-inline-actions">
                        <button
                          type="button"
                          className="btn-link-muted"
                          onClick={() => onEditBudget(budget)}
                        >
                          Edit
                        </button>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          className="btn-link-danger"
                          onClick={() => onDeleteBudget(budget)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    <CircularProgressRing percentage={pct} color={meta.color} size={56} />
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
