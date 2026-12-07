import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icons.jsx";
import { currentMonth, formatMonthLabel } from "../utils/constants.js";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export default function MonthPicker({ month, onChange, variant = "light" }) {
  const [open, setOpen] = useState(false);
  const parsedYear = Number((month || currentMonth()).slice(0, 4));
  const parsedMonth = Number((month || currentMonth()).slice(5, 7));
  const [viewYear, setViewYear] = useState(parsedYear);
  const wrapRef = useRef(null);

  useEffect(() => {
    setViewYear(Number((month || currentMonth()).slice(0, 4)));
  }, [month]);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleKey(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  function selectMonth(idx) {
    const next = `${viewYear}-${String(idx + 1).padStart(2, "0")}`;
    onChange(next);
    setOpen(false);
  }

  return (
    <div className="month-picker" ref={wrapRef}>
      <button
        type="button"
        className={`month-pill month-pill-${variant}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Select month, currently ${formatMonthLabel(month)}`}
      >
        <span>{formatMonthLabel(month)}</span>
        <Icon name="chevron-down" size={15} />
      </button>

      {open && (
        <div className="month-popover" role="dialog" aria-label="Choose month">
          <div className="month-popover-head">
            <button
              type="button"
              className="icon-btn-sm"
              onClick={() => setViewYear((y) => y - 1)}
              aria-label="Previous year"
            >
              <Icon name="chevron-left" size={16} />
            </button>
            <strong>{viewYear}</strong>
            <button
              type="button"
              className="icon-btn-sm"
              onClick={() => setViewYear((y) => y + 1)}
              aria-label="Next year"
            >
              <Icon name="chevron-right" size={16} />
            </button>
          </div>

          <div className="month-grid">
            {MONTHS.map((label, idx) => {
              const isSelected = viewYear === parsedYear && idx + 1 === parsedMonth;
              return (
                <button
                  key={label}
                  type="button"
                  className={`month-cell ${isSelected ? "active" : ""}`}
                  onClick={() => selectMonth(idx)}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="month-popover-foot">
            <button
              type="button"
              className="btn-link-sm"
              onClick={() => {
                onChange(currentMonth());
                setOpen(false);
              }}
            >
              Jump to current month
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
