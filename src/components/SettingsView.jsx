import { useCallback, useEffect, useState } from "react";
import { api, API_BASE_URL } from "../api/client.js";
import { Icon } from "./Icons.jsx";
import {
  CURRENCIES,
  exportTransactionsCsv,
  getInitials,
} from "../utils/constants.js";

export default function SettingsView({
  user,
  month,
  currency,
  onCurrencyChange,
  onLogout,
  onNavigate,
  onNotify,
}) {
  const [health, setHealth] = useState({
    status: "checking",
    latencyMs: null,
    database: "",
    error: "",
  });
  const [exporting, setExporting] = useState(false);

  const checkHealth = useCallback(async () => {
    setHealth((prev) => ({ ...prev, status: "checking", error: "" }));
    const started = performance.now();
    try {
      const res = await api.health();
      const latencyMs = Math.max(1, Math.round(performance.now() - started));
      setHealth({
        status: "online",
        latencyMs,
        database: res.database || res.db || "PostgreSQL connected",
        error: "",
      });
    } catch (err) {
      setHealth({
        status: "offline",
        latencyMs: null,
        database: "",
        error: err.message || "Unable to reach backend",
      });
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  async function handleExportCsv() {
    setExporting(true);
    try {
      const data = await api.listExpenses({});
      const rows = data.expenses || [];
      if (rows.length === 0) {
        onNotify?.("No transactions to export yet.");
        return;
      }
      exportTransactionsCsv(rows, `expense-tracker-transactions-${month || "all"}.csv`);
      onNotify?.(`Exported ${rows.length} transaction${rows.length === 1 ? "" : "s"} to CSV.`);
    } catch (err) {
      onNotify?.(err.message || "Failed to export CSV.", "error");
    } finally {
      setExporting(false);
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
          <h1 className="view-title">Settings</h1>
        </div>
      </header>

      <div className="settings-grid">
        {/* Account Profile Card */}
        <section className="surface-card profile-card" aria-label="Account profile">
          <div className="profile-avatar-lg">{getInitials(user?.name)}</div>
          <div className="profile-meta">
            <h2>{user?.name || "Expense Tracker Member"}</h2>
            <p>{user?.email || "Signed in via JWT"}</p>
            <span className="status-pill status-pill-purple">
              <Icon name="check" size={12} />
              <span>Cloud Sync Enabled</span>
            </span>
          </div>
        </section>

        {/* Currency Switcher */}
        <section className="surface-card" aria-label="Currency preference">
          <div className="settings-card-head">
            <h2>Display Currency</h2>
            <p>Applied across balances, reports, budgets, and goals.</p>
          </div>

          <div className="currency-options" role="radiogroup" aria-label="Select currency">
            {Object.values(CURRENCIES).map((curr) => {
              const active = currency === curr.code;
              return (
                <button
                  key={curr.code}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`currency-card ${active ? "active" : ""}`}
                  onClick={() => onCurrencyChange(curr.code)}
                >
                  <span className="currency-symbol">{curr.symbol}</span>
                  <div className="currency-text">
                    <strong>{curr.code}</strong>
                    <span>{curr.label}</span>
                  </div>
                  {active && (
                    <span className="currency-check" aria-hidden="true">
                      <Icon name="check" size={14} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Live API & PostgreSQL Health Card */}
        <section className="surface-card" aria-label="API and database status">
          <div className="settings-row-head">
            <div>
              <h2>API & Database Health</h2>
              <p className="settings-sub-mono">{API_BASE_URL}</p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={checkHealth}
              disabled={health.status === "checking"}
            >
              <Icon name="refresh" size={14} />
              <span>{health.status === "checking" ? "Checking..." : "Re-check"}</span>
            </button>
          </div>

          <div
            className={`health-status-box health-${health.status}`}
            data-testid="health-status"
          >
            <span className="health-dot" aria-hidden="true" />
            <div>
              <strong>
                {health.status === "online"
                  ? "Connected — PostgreSQL & API Online"
                  : health.status === "checking"
                  ? "Checking connection..."
                  : "Service Unreachable"}
              </strong>
              <p>
                {health.status === "online"
                  ? `${health.database} · ${health.latencyMs}ms response`
                  : health.error || "Verifying live PostgreSQL health endpoint"}
              </p>
            </div>
          </div>
        </section>

        {/* Export CSV & Log Out */}
        <section className="surface-card" aria-label="Data and session actions">
          <div className="settings-card-head">
            <h2>Data & Session</h2>
            <p>Download your complete ledger or sign out of this device.</p>
          </div>

          <div className="settings-action-list">
            <button
              type="button"
              className="settings-action-btn"
              onClick={handleExportCsv}
              disabled={exporting}
            >
              <div className="settings-action-left">
                <div className="cat-icon-tile" style={{ background: "#F2EEFF", color: "#6D4AFF" }}>
                  <Icon name="download" size={18} />
                </div>
                <div>
                  <strong>{exporting ? "Exporting CSV..." : "Export Transactions (CSV)"}</strong>
                  <span>Download all income & expense records</span>
                </div>
              </div>
              <Icon name="chevron-right" size={16} />
            </button>

            <button
              type="button"
              className="settings-action-btn settings-action-danger"
              onClick={onLogout}
            >
              <div className="settings-action-left">
                <div className="cat-icon-tile" style={{ background: "#FFF0ED", color: "#EF4444" }}>
                  <Icon name="logout" size={18} />
                </div>
                <div>
                  <strong>Log Out</strong>
                  <span>End your authenticated session</span>
                </div>
              </div>
              <Icon name="chevron-right" size={16} />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
