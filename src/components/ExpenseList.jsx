import { CATEGORIES } from "./ExpenseForm.jsx";

const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

export default function ExpenseList({
  expenses,
  loading,
  month,
  category,
  search,
  editingId,
  onMonthChange,
  onCategoryChange,
  onSearchChange,
  onEdit,
  onDelete,
}) {
  return (
    <section className="card">
      <div className="section-head">
        <h2>Expenses ({expenses.length})</h2>
      </div>

      <div className="filter-bar">
        <input
          type="month"
          aria-label="Filter by month"
          value={month}
          onChange={(e) => onMonthChange(e.target.value)}
        />

        <select
          aria-label="Filter by category"
          value={category}
          onChange={(e) => onCategoryChange(e.target.value)}
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <input
          type="search"
          aria-label="Search expenses"
          placeholder="Search title or notes..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="empty-state">Loading expenses...</div>
      ) : expenses.length === 0 ? (
        <div className="empty-state">
          No expenses match this filter. Add your first expense on the left!
        </div>
      ) : (
        <div className="expense-list">
          {expenses.map((item) => (
            <article
              key={item.id}
              className={`expense-row ${editingId === item.id ? "editing" : ""}`}
            >
              <div>
                <div className="expense-title">{item.title}</div>
                <div className="expense-meta">
                  <span className="badge">{item.category}</span>
                  <span>{item.expense_date}</span>
                  {item.notes && <span>· {item.notes}</span>}
                </div>
              </div>

              <div className="expense-right">
                <div className="expense-amount">{money.format(item.amount)}</div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onEdit(item)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => onDelete(item)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
