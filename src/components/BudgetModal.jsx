import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icons.jsx";
import { CURRENCIES, EXPENSE_CATEGORIES, extractErrorMessage } from "../utils/constants.js";

export default function BudgetModal({
  open,
  editingBudget,
  currency = "INR",
  onClose,
  onSave,
}) {
  const [category, setCategory] = useState("Food");
  const [limitAmount, setLimitAmount] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const amountRef = useRef(null);
  const sheetRef = useRef(null);
  const symbol = (CURRENCIES[currency] || CURRENCIES.INR).symbol;

  useEffect(() => {
    if (!open) return;
    if (editingBudget) {
      setCategory(editingBudget.category || "Food");
      setLimitAmount(String(editingBudget.limit_amount ?? ""));
      setError("");
    } else {
      setCategory("Food");
      setLimitAmount("");
      setError("");
    }
  }, [open, editingBudget]);

  useEffect(() => {
    if (!open) return;
    if (sheetRef.current && !sheetRef.current.contains(document.activeElement)) {
      amountRef.current?.focus();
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

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const parsed = Number(limitAmount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError("Monthly budget limit must be greater than 0.");
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          category,
          limit_amount: Number(parsed.toFixed(2)),
        },
        editingBudget?.id ?? null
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
        aria-labelledby="budget-modal-title"
      >
        <div className="modal-header">
          <h2 id="budget-modal-title">
            {editingBudget ? "Edit Monthly Budget" : "Set Monthly Budget"}
          </h2>
          <button
            type="button"
            className="icon-btn-round"
            onClick={onClose}
            disabled={saving}
            aria-label="Close budget modal"
          >
            <Icon name="close" size={18} />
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
            <label htmlFor="budget-category">Expense Category</label>
            <select
              id="budget-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              disabled={Boolean(editingBudget)}
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="budget-limit">Monthly Limit ({symbol})</label>
            <input
              ref={amountRef}
              id="budget-limit"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              value={limitAmount}
              onChange={(e) => setLimitAmount(e.target.value)}
              placeholder="7500"
              required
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
              {saving ? "Saving..." : editingBudget ? "Update Budget" : "Save Budget"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
