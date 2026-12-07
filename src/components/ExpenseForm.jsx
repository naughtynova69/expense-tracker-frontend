import { useEffect, useState } from "react";

export const CATEGORIES = [
  "Food",
  "Transport",
  "Housing",
  "Utilities",
  "Entertainment",
  "Health",
  "Shopping",
  "Education",
  "Other",
];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function ExpenseForm({ editingExpense, onSave, onCancelEdit }) {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [expenseDate, setExpenseDate] = useState(todayIso());
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingExpense) {
      setTitle(editingExpense.title);
      setAmount(String(editingExpense.amount));
      setCategory(editingExpense.category);
      setExpenseDate(editingExpense.expense_date);
      setNotes(editingExpense.notes || "");
      setError("");
    } else {
      setTitle("");
      setAmount("");
      setCategory("Food");
      setExpenseDate(todayIso());
      setNotes("");
      setError("");
    }
  }, [editingExpense]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Amount must be a number greater than 0.");
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          title: title.trim(),
          amount: Number(parsedAmount.toFixed(2)),
          category,
          expense_date: expenseDate,
          notes: notes.trim(),
        },
        editingExpense?.id ?? null
      );

      if (!editingExpense) {
        setTitle("");
        setAmount("");
        setNotes("");
      }
    } catch (err) {
      const detail = err.details?.[0]?.message;
      setError(detail ? `${err.message}: ${detail}` : err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card">
      <div className="section-head">
        <h2>{editingExpense ? "Edit Expense" : "Add Expense"}</h2>
        {editingExpense && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onCancelEdit}>
            Cancel
          </button>
        )}
      </div>

      {error && <div className="alert-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="exp-title">Title</label>
          <input
            id="exp-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Groceries, Metro card, Rent..."
            maxLength={140}
            required
          />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <div className="field">
            <label htmlFor="exp-amount">Amount (₹)</label>
            <input
              id="exp-amount"
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="250.00"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="exp-date">Date</label>
            <input
              id="exp-date"
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="exp-category">Category</label>
          <select
            id="exp-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="exp-notes">Notes (optional)</label>
          <textarea
            id="exp-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional context..."
            maxLength={500}
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          style={{ width: "100%" }}
          disabled={saving}
        >
          {saving
            ? "Saving..."
            : editingExpense
            ? "Update Expense"
            : "Add Expense"}
        </button>
      </form>
    </section>
  );
}
