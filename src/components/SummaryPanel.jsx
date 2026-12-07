const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

function formatMonthLabel(yearMonth) {
  if (!yearMonth) return "Selected Month";
  const [y, m] = yearMonth.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function SummaryPanel({ summary, loading }) {
  const total = summary?.total ?? 0;
  const count = summary?.count ?? 0;
  const average = count > 0 ? total / count : 0;
  const topCategory = summary?.byCategory?.[0] ?? null;

  return (
    <>
      <section className="summary-grid" aria-label="Monthly summary">
        <div className="card">
          <div className="stat-label">Monthly Total</div>
          <div className="stat-value">{loading ? "..." : money.format(total)}</div>
          <div className="stat-sub">{formatMonthLabel(summary?.month)}</div>
        </div>

        <div className="card">
          <div className="stat-label">Transactions</div>
          <div className="stat-value">{loading ? "..." : count}</div>
          <div className="stat-sub">Avg {money.format(average)} / entry</div>
        </div>

        <div className="card">
          <div className="stat-label">Top Category</div>
          <div className="stat-value" style={{ fontSize: 22 }}>
            {loading ? "..." : topCategory ? topCategory.category : "—"}
          </div>
          <div className="stat-sub">
            {topCategory ? `${money.format(topCategory.total)} (${topCategory.count} items)` : "No spend yet"}
          </div>
        </div>
      </section>

      {summary?.byCategory?.length > 0 && (
        <section className="card" style={{ marginBottom: 18 }}>
          <div className="section-head" style={{ marginBottom: 6 }}>
            <h2>Spending by Category ({formatMonthLabel(summary.month)})</h2>
          </div>
          <div className="breakdown-list">
            {summary.byCategory.map((item) => {
              const pct = total > 0 ? Math.round((item.total / total) * 100) : 0;
              return (
                <div key={item.category} className="breakdown-row">
                  <div className="breakdown-meta">
                    <span>
                      <strong>{item.category}</strong>{" "}
                      <span style={{ color: "var(--muted)" }}>({item.count})</span>
                    </span>
                    <span>
                      {money.format(item.total)} · {pct}%
                    </span>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}
