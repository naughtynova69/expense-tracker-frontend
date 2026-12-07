import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icons.jsx";
import { CURRENCIES, GOAL_ICONS, extractErrorMessage } from "../utils/constants.js";

export default function GoalModal({
  open,
  editingGoal,
  currency = "INR",
  onClose,
  onSave,
}) {
  const [title, setTitle] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [currentAmount, setCurrentAmount] = useState("0");
  const [targetDate, setTargetDate] = useState("");
  const [icon, setIcon] = useState("target");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const titleRef = useRef(null);
  const sheetRef = useRef(null);
  const symbol = (CURRENCIES[currency] || CURRENCIES.INR).symbol;

  useEffect(() => {
    if (!open) return;
    if (editingGoal) {
      setTitle(editingGoal.title || "");
      setTargetAmount(String(editingGoal.target_amount ?? ""));
      setCurrentAmount(String(editingGoal.current_amount ?? 0));
      setTargetDate(
        editingGoal.target_date ? String(editingGoal.target_date).slice(0, 10) : ""
      );
      setIcon(editingGoal.icon || "target");
      setError("");
    } else {
      setTitle("");
      setTargetAmount("");
      setCurrentAmount("0");
      setTargetDate("");
      setIcon("target");
      setError("");
    }
  }, [open, editingGoal]);

  useEffect(() => {
    if (!open) return;
    if (sheetRef.current && !sheetRef.current.contains(document.activeElement)) {
      titleRef.current?.focus();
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

    const trimmed = title.trim();
    if (!trimmed) {
      setError("Please enter a goal name.");
      return;
    }

    const target = Number(targetAmount);
    const current = Number(currentAmount || 0);
    if (!Number.isFinite(target) || target <= 0) {
      setError("Target amount must be greater than 0.");
      return;
    }
    if (!Number.isFinite(current) || current < 0) {
      setError("Saved amount cannot be negative.");
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          title: trimmed,
          target_amount: Number(target.toFixed(2)),
          current_amount: Number(current.toFixed(2)),
          target_date: targetDate || null,
          icon,
        },
        editingGoal?.id ?? null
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
      <div ref={sheetRef} className="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="goal-modal-title">
        <div className="modal-header">
          <h2 id="goal-modal-title">{editingGoal ? "Edit Savings Goal" : "New Savings Goal"}</h2>
          <button
            type="button"
            className="icon-btn-round"
            onClick={onClose}
            disabled={saving}
            aria-label="Close goal modal"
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
            <label htmlFor="goal-title">Goal Name</label>
            <input
              ref={titleRef}
              id="goal-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="House by the Sea, Emergency Fund, New Laptop..."
              maxLength={120}
              required
            />
          </div>

          <div className="field-row-2">
            <div className="field">
              <label htmlFor="goal-target">Target Amount ({symbol})</label>
              <input
                id="goal-target"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder="10000"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="goal-current">Saved So Far ({symbol})</label>
              <input
                id="goal-current"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                value={currentAmount}
                onChange={(e) => setCurrentAmount(e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="goal-date">Target Date (optional)</label>
            <input
              id="goal-date"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </div>

          <div className="field">
            <span className="field-label">Icon</span>
            <div className="icon-picker-row">
              {GOAL_ICONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`icon-choice ${icon === opt.id ? "active" : ""}`}
                  style={{
                    background: opt.bg,
                    color: opt.color,
                  }}
                  onClick={() => setIcon(opt.id)}
                  aria-label={opt.label}
                  aria-pressed={icon === opt.id}
                >
                  <Icon name={opt.id === "home" ? "home-goal" : opt.id} size={18} />
                </button>
              ))}
            </div>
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
              {saving ? "Saving..." : editingGoal ? "Update Goal" : "Create Goal"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
