import { useMemo, useState } from "react";
import { Icon } from "./Icons.jsx";
import MonthPicker from "./MonthPicker.jsx";
import { BarChart, DonutChart } from "./Charts.jsx";
import {
  CHART_PALETTE,
  formatMoney,
  getCategoryMeta,
} from "../utils/constants.js";

export default function ReportView({
  month,
  onMonthChange,
  summary,
  loading,
  currency,
  onNavigate,
  onOpenAdd,
}) {
  const [reportTab, setReportTab] = useState("expenses");
  const [chartType, setChartType] = useState("donut");
  const [selectedCategory, setSelectedCategory] = useState(null);

  const isIncome = reportTab === "income";
  const rawCategories = isIncome
    ? summary?.incomeByCategory || []
    : summary?.byCategory || [];

  const totalAmount = isIncome
    ? Number(summary?.totalIncome ?? 0)
    : Number(summary?.total ?? 0);

  const chartItems = useMemo(
    () =>
      rawCategories.map((item, idx) => {
        const meta = getCategoryMeta(item.category);
        return {
          ...item,
          total: Number(item.total || 0),
          color: CHART_PALETTE[idx % CHART_PALETTE.length] || meta.color,
          meta,
        };
      }),
    [rawCategories]
  );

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
          <h1 className="view-title">Report</h1>
        </div>
        <MonthPicker month={month} onChange={onMonthChange} variant="light" />
      </header>

      <div
        className="segmented-control report-tabs"
        role="tablist"
        aria-label="Report type"
      >
        <button
          type="button"
          role="tab"
          aria-selected={reportTab === "expenses"}
          className={`seg-btn ${reportTab === "expenses" ? "active" : ""}`}
          onClick={() => {
            setReportTab("expenses");
            setSelectedCategory(null);
          }}
        >
          Expenses
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={reportTab === "income"}
          className={`seg-btn ${reportTab === "income" ? "active" : ""}`}
          onClick={() => {
            setReportTab("income");
            setSelectedCategory(null);
          }}
        >
          Income
        </button>
      </div>

      <div className="report-grid">
        {/* Chart Card */}
        <section className="surface-card report-chart-card">
          <div className="card-head-row">
            <h2>{isIncome ? "Income Report" : "Expenses Report"}</h2>
            <div className="chart-toggle-pill" role="group" aria-label="Chart visualization">
              <button
                type="button"
                className={`chart-toggle-btn ${chartType === "bar" ? "active" : ""}`}
                onClick={() => setChartType("bar")}
                aria-label="Bar chart view"
                aria-pressed={chartType === "bar"}
              >
                <Icon name="bar-chart" size={16} />
              </button>
              <button
                type="button"
                className={`chart-toggle-btn ${chartType === "donut" ? "active" : ""}`}
                onClick={() => setChartType("donut")}
                aria-label="Donut chart view"
                aria-pressed={chartType === "donut"}
              >
                <Icon name="donut-chart" size={16} />
              </button>
            </div>
          </div>

          {loading && !summary ? (
            <div className="chart-skeleton-wrap">
              <div className="skeleton skeleton-donut" />
            </div>
          ) : chartType === "donut" ? (
            <DonutChart
              items={chartItems}
              total={totalAmount}
              centerLabel={isIncome ? "Total Income" : "Total Expenses"}
              currency={currency}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
            />
          ) : (
            <BarChart
              items={chartItems}
              total={totalAmount}
              currency={currency}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
            />
          )}

          {chartItems.length > 0 && (
            <div className="chart-legend">
              {chartItems.slice(0, 6).map((item) => (
                <button
                  key={item.category}
                  type="button"
                  className={`legend-chip ${
                    selectedCategory === item.category ? "active" : ""
                  }`}
                  onClick={() =>
                    setSelectedCategory(
                      selectedCategory === item.category ? null : item.category
                    )
                  }
                >
                  <span
                    className="legend-dot"
                    style={{ background: item.color }}
                    aria-hidden="true"
                  />
                  <span>{item.category}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Category Breakdown Column */}
        <section className="breakdown-col" aria-label="Category breakdown">
          <div className="breakdown-header">
            <span className="breakdown-heading">
              {isIncome ? "All Income" : "All Expenses"}
            </span>
            <span className="breakdown-total tabular-nums">
              Total <strong>{formatMoney(totalAmount, currency)}</strong>
            </span>
          </div>

          {chartItems.length === 0 ? (
            <div className="empty-card">
              <div className="empty-icon-wrap">
                <Icon name="report" size={24} />
              </div>
              <h3>No {isIncome ? "income" : "expenses"} this month</h3>
              <p>
                Log {isIncome ? "an income entry" : "an expense"} to see your category
                breakdown and month-over-month trends.
              </p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onOpenAdd(isIncome ? "income" : "expense")}
              >
                <Icon name="plus" size={16} />
                <span>Add {isIncome ? "Income" : "Expense"}</span>
              </button>
            </div>
          ) : (
            <div className="breakdown-cards">
              {chartItems.map((item) => {
                const pct =
                  totalAmount > 0 ? Math.round((item.total / totalAmount) * 1000) / 10 : 0;
                const deltaPct = item.deltaPct;
                const hasDelta = deltaPct !== null && deltaPct !== undefined;
                const isUp = Number(deltaPct) > 0;
                const isSelected = selectedCategory === item.category;

                return (
                  <article
                    key={item.category}
                    className={`breakdown-card ${isSelected ? "selected" : ""}`}
                    onClick={() =>
                      setSelectedCategory(isSelected ? null : item.category)
                    }
                  >
                    <div className="breakdown-card-top">
                      <div className="breakdown-card-left">
                        <div
                          className="cat-icon-tile"
                          style={{ background: item.meta.bg, color: item.meta.color }}
                        >
                          <Icon name={item.meta.icon} size={19} />
                        </div>
                        <div>
                          <div className="breakdown-cat-name">{item.category}</div>
                          <div className="breakdown-cat-sub">
                            {pct}% of total · {item.count} item{item.count === 1 ? "" : "s"}
                          </div>
                        </div>
                      </div>

                      <div className="breakdown-card-right">
                        <div className="breakdown-amount tabular-nums">
                          {formatMoney(item.total, currency)}
                        </div>
                        <div className="breakdown-delta-row">
                          {hasDelta ? (
                            <>
                              <span
                                className={`delta-badge tabular-nums ${
                                  isUp
                                    ? isIncome
                                      ? "delta-good"
                                      : "delta-warn"
                                    : isIncome
                                    ? "delta-warn"
                                    : "delta-good"
                                }`}
                              >
                                {isUp ? "+" : ""}
                                {deltaPct}%
                              </span>
                              <span className="delta-label">vs last month</span>
                            </>
                          ) : (
                            <span className="delta-label">New this month</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="breakdown-bar-track">
                      <div
                        className="breakdown-bar-fill"
                        style={{
                          width: `${Math.max(4, Math.min(100, pct))}%`,
                          background: item.color,
                        }}
                      />
                    </div>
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
