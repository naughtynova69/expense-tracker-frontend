const rawBase = import.meta.env.VITE_API_URL || "http://localhost:5000";
export const API_BASE_URL = rawBase.replace(/\/$/, "");

const TOKEN_KEY = "expense_tracker_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request(path, { method = "GET", body, auth = true } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, `Cannot reach API at ${API_BASE_URL}. Check if backend is running.`);
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(
      response.status,
      data.error || `Request failed (${response.status})`,
      data.details || null
    );
  }

  return data;
}

export const api = {
  health: () => request("/api/health", { auth: false }),

  signup: (payload) => request("/api/auth/signup", { method: "POST", body: payload, auth: false }),
  login: (payload) => request("/api/auth/login", { method: "POST", body: payload, auth: false }),
  me: () => request("/api/auth/me"),

  listExpenses: ({ category, month, type, search } = {}) => {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (month) params.set("month", month);
    if (type) params.set("type", type);
    if (search) params.set("search", search);
    const qs = params.toString();
    return request(`/api/expenses${qs ? `?${qs}` : ""}`);
  },

  getSummary: (month) => {
    const qs = month ? `?month=${encodeURIComponent(month)}` : "";
    return request(`/api/expenses/summary${qs}`);
  },

  createExpense: (payload) => request("/api/expenses", { method: "POST", body: payload }),
  updateExpense: (id, payload) => request(`/api/expenses/${id}`, { method: "PUT", body: payload }),
  deleteExpense: (id) => request(`/api/expenses/${id}`, { method: "DELETE" }),

  listGoals: () => request("/api/goals"),
  createGoal: (payload) => request("/api/goals", { method: "POST", body: payload }),
  updateGoal: (id, payload) => request(`/api/goals/${id}`, { method: "PUT", body: payload }),
  deleteGoal: (id) => request(`/api/goals/${id}`, { method: "DELETE" }),

  listBudgets: (month) => {
    const qs = month ? `?month=${encodeURIComponent(month)}` : "";
    return request(`/api/budgets${qs}`);
  },
  saveBudget: (payload) => request("/api/budgets", { method: "POST", body: payload }),
  updateBudget: (id, payload) => request(`/api/budgets/${id}`, { method: "PUT", body: payload }),
  deleteBudget: (id) => request(`/api/budgets/${id}`, { method: "DELETE" }),
};
