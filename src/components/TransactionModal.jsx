import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icons.jsx";
import {
  CURRENCIES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  extractErrorMessage,
  todayIso,
} from "../utils/constants.js";

export default function TransactionModal({
  open,
  editingItem,
  defaultType = "expense",
  currency = "INR",
  onClose,
  onSave,
}) {
  const [type, setType] = useState("expense");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [expenseDate, setExpenseDate] = useState(todayIso());
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const titleInputRef = useRef(null);
  const sheetRef = useRef(null);
  const categories = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const currencySymbol = (CURRENCIES[currency] || CURRENCIES.INR).symbol;

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      const nextType = editingItem.type === "income" ? "income" : "expense";
      setType(nextType);
      setTitle(editingItem.title || "");
      setAmount(String(editingItem.amount ?? ""));
      setCategory(
        editingItem.category || (nextType === "income" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0])
      );
      setExpenseDate(String(editingItem.expense_date || todayIso()).slice(0, 10));
      setNotes(editingItem.notes || "");
      setError("");
    } else {
      const nextType = defaultType === "income" ? "income" : "expense";
      setType(nextType);
      setTitle("");
      setAmount("");
      setCategory(nextType === "income" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
      setExpenseDate(todayIso());
      setNotes("");
      setError("");
    }
  }, [open, editingItem, defaultType]);

  useEffect(() => {
    if (!open) return;
    if (sheetRef.current && !sheetRef.current.contains(document.activeElement)) {
      titleInputRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleKey(e) {
      if (e.key === "Escape" && !saving) onClose();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, saving, onClose]);

  if (!open) return null;

  function handleTypeSwitch(nextType) {
    setType(nextType);
    const validList = nextType === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!validList.includes(category)) {
      setCategory(validList[0]);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Please enter a title for this transaction.");
      return;
    }

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Amount must be a number greater than 0.");
      return;
    }

    if (!expenseDate) {
      setError("Please choose a valid date.");
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          type,
          title: trimmedTitle,
          amount: Number(parsedAmount.toFixed(2)),
          category,
          expense_date: expenseDate,
          notes: notes.trim(),
        },
        editingItem?.id ?? null
      );
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div
        ref={sheetRef}
        className="modal-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tx-modal-title"
      >
        <div className="modal-header">
          <h2 id="tx-modal-title">
            {editingItem ? "Edit Transaction" : "Add Transaction"}
          </h2>
          <button
            type="button"
            className="icon-btn-round"
            onClick={onClose}
            disabled={saving}
            aria-label="Close transaction modal"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="segmented-control" role="tablist" aria-label="Transaction type">
          <button
            type="button"
            role="tab"
            aria-selected={type === "expense"}
            className={`seg-btn ${type === "expense" ? "active" : ""}`}
            onClick={() => handleTypeSwitch("expense")}
          >
            Expense
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={type === "income"}
            className={`seg-btn ${type === "income" ? "active" : ""}`}
            onClick={() => handleTypeSwitch("income")}
          >
            Income
          </button>
        </div>

        {error && (
          <div className="alert-error" role="alert">
            <Icon name="alert" size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="tx-title">Title</label>
            <input
              ref={titleInputRef}
              id="tx-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === "income"
                  ? "Monthly salary, Freelance invoice..."
                  : "Groceries, Cafe coffee, Metro pass..."
              }
              maxLength={140}
              required
            />
          </div>

          <div className="field-row-2">
            <div className="field">
              <label htmlFor="tx-amount">Amount ({currencySymbol})</label>
              <input
                id="tx-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="tx-date">Date</label>
              <input
                id="tx-date"
                type="date"
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="tx-category">Category</label>
            <select
              id="tx-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="tx-notes">Notes (optional)</label>
            <textarea
              id="tx-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add merchant, payment method, or tag..."
              maxLength={500}
            />
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving
                ? "Saving..."
                : editingItem
                ? "Save Changes"
                : type === "income"
                ? "Add Income"
                : "Add Expense"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
