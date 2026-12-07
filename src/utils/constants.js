export const EXPENSE_CATEGORIES = [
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

export const INCOME_CATEGORIES = [
  "Salary",
  "Freelance",
  "Investments",
  "Gift",
  "Refund",
  "Other",
];

export const ALL_CATEGORIES = Array.from(new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES]));

export const CURRENCIES = {
  INR: { code: "INR", symbol: "₹", locale: "en-IN", label: "Indian Rupee" },
  USD: { code: "USD", symbol: "$", locale: "en-US", label: "US Dollar" },
  EUR: { code: "EUR", symbol: "€", locale: "de-DE", label: "Euro" },
};

export const CURRENCY_STORAGE_KEY = "ledgerly_currency";

export function loadSavedCurrency() {
  const saved = localStorage.getItem(CURRENCY_STORAGE_KEY);
  return saved && CURRENCIES[saved] ? saved : "INR";
}

export const CATEGORY_META = {
  Food: { color: "#2295F2", bg: "#EBF5FF", icon: "food" },
  Shopping: { color: "#FF7A00", bg: "#FFF3E6", icon: "shopping" },
  Transport: { color: "#7E57FF", bg: "#F2EEFF", icon: "transport" },
  Housing: { color: "#EF5338", bg: "#FFF0ED", icon: "housing" },
  Utilities: { color: "#0EA5E9", bg: "#E0F2FE", icon: "utilities" },
  Entertainment: { color: "#EC4899", bg: "#FCE7F3", icon: "entertainment" },
  Health: { color: "#27B866", bg: "#E8F9EF", icon: "health" },
  Education: { color: "#8B5CF6", bg: "#F3EFFE", icon: "education" },
  Salary: { color: "#27B866", bg: "#E8F9EF", icon: "salary" },
  Freelance: { color: "#7E57FF", bg: "#F2EEFF", icon: "freelance" },
  Investments: { color: "#2295F2", bg: "#EBF5FF", icon: "investments" },
  Gift: { color: "#EC4899", bg: "#FCE7F3", icon: "gift" },
  Refund: { color: "#14B8A6", bg: "#E6FAF8", icon: "refund" },
  Other: { color: "#64748B", bg: "#F1F5F9", icon: "other" },
};

export const CHART_PALETTE = [
  "#7E57FF",
  "#2295F2",
  "#27B866",
  "#FF7A00",
  "#EF5338",
  "#EC4899",
  "#14B8A6",
  "#F59E0B",
  "#6366F1",
];

export const GOAL_ICONS = [
  { id: "target", label: "Target", color: "#7E57FF", bg: "#F2EEFF" },
  { id: "home", label: "Home", color: "#EF5338", bg: "#FFF0ED" },
  { id: "car", label: "Car", color: "#FF7A00", bg: "#FFF3E6" },
  { id: "education", label: "Education", color: "#8B5CF6", bg: "#F3EFFE" },
  { id: "plane", label: "Travel", color: "#2295F2", bg: "#EBF5FF" },
  { id: "health", label: "Emergency", color: "#27B866", bg: "#E8F9EF" },
];

export function getCategoryMeta(category) {
  return CATEGORY_META[category] || CATEGORY_META.Other;
}

export function getGoalIconMeta(iconId) {
  return GOAL_ICONS.find((item) => item.id === iconId) || GOAL_ICONS[0];
}

export function formatMoney(amount, currencyCode = "INR", { showSign = false } = {}) {
  const cfg = CURRENCIES[currencyCode] || CURRENCIES.INR;
  const num = Number(amount) || 0;
  const formatter = new Intl.NumberFormat(cfg.locale, {
    style: "currency",
    currency: cfg.code,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const formatted = formatter.format(Math.abs(num));
  if (num < 0) return `-${formatted}`;
  if (showSign && num > 0) return `+${formatted}`;
  return formatted;
}

export function formatMoneyCompact(amount, currencyCode = "INR") {
  const cfg = CURRENCIES[currencyCode] || CURRENCIES.INR;
  const num = Number(amount) || 0;
  return new Intl.NumberFormat(cfg.locale, {
    style: "currency",
    currency: cfg.code,
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function splitMoneyParts(amount, currencyCode = "INR") {
  const cfg = CURRENCIES[currencyCode] || CURRENCIES.INR;
  const num = Number(amount) || 0;
  const formatter = new Intl.NumberFormat(cfg.locale, {
    style: "currency",
    currency: cfg.code,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const parts = formatter.formatToParts(num);
  let main = "";
  let fraction = "";
  let sawDecimal = false;
  for (const part of parts) {
    if (part.type === "decimal") {
      sawDecimal = true;
      fraction += part.value;
    } else if (part.type === "fraction" && sawDecimal) {
      fraction += part.value;
    } else if (sawDecimal && part.type === "currency") {
      fraction += part.value;
    } else {
      main += part.value;
    }
  }
  return { main, fraction };
}

export function currentMonth() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function todayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatMonthLabel(yearMonth) {
  if (!yearMonth || !/^\d{4}-\d{2}$/.test(yearMonth)) return "All Months";
  const [y, m] = yearMonth.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function shiftMonth(yearMonth, delta) {
  const base = /^\d{4}-\d{2}$/.test(yearMonth) ? yearMonth : currentMonth();
  const [y, m] = base.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function formatGroupDate(isoDate) {
  if (!isoDate) return "Unknown date";
  const clean = String(isoDate).slice(0, 10);
  const [y, m, d] = clean.split("-").map(Number);
  if (!y || !m || !d) return clean;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatShortDate(isoDate) {
  if (!isoDate) return "";
  const clean = String(isoDate).slice(0, 10);
  const [y, m, d] = clean.split("-").map(Number);
  if (!y || !m || !d) return clean;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function extractErrorMessage(err) {
  const detail = err?.details?.[0]?.message;
  if (detail) return `${err.message}: ${detail}`;
  return err?.message || "Something went wrong. Please try again.";
}

function escapeCsvCell(value) {
  const str = String(value ?? "");
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTransactionsCsv(transactions, filename = "ledgerly-transactions.csv") {
  const headers = ["Date", "Type", "Title", "Category", "Amount", "Notes"];
  const rows = transactions.map((t) => [
    String(t.expense_date || "").slice(0, 10),
    t.type || "expense",
    t.title || "",
    t.category || "Other",
    Number(t.amount || 0).toFixed(2),
    t.notes || "",
  ]);
  const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
