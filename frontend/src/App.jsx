
import { useEffect, useState } from "react";
import {
  Wallet, Plus, Trash2, TrendingUp,
  Receipt, RefreshCw, AlertCircle
} from "lucide-react";
import "./App.css";

const API_URL = "http://127.0.0.1:8001/api";

const CATEGORIES = [
  "Food", "Transport", "Shopping",
  "Bills", "Entertainment", "Other"
];

const initialForm = {
  title: "",
  amount: "",
  category: "Food"
};

function App() {
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function fetchData() {
    setLoading(true);
    setError("");

    try {
      const [expensesResponse, summaryResponse] =
        await Promise.all([
          fetch(`${API_URL}/expenses`),
          fetch(`${API_URL}/expenses/summary`)
        ]);

      if (!expensesResponse.ok || !summaryResponse.ok) {
        throw new Error("Failed to retrieve expense data");
      }

      const expenseData = await expensesResponse.json();
      const summaryData = await summaryResponse.json();

      setExpenses(expenseData);
      setSummary(summaryData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

useEffect(() => {
  async function loadInitialData() {
    try {
      const [expensesResponse, summaryResponse] =
        await Promise.all([
          fetch(`${API_URL}/expenses`),
          fetch(`${API_URL}/expenses/summary`)
        ]);

      if (!expensesResponse.ok || !summaryResponse.ok) {
        throw new Error("Failed to retrieve expense data");
      }

      const expenseData = await expensesResponse.json();
      const summaryData = await summaryResponse.json();

      setExpenses(expenseData);
      setSummary(summaryData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  loadInitialData();
}, []);


  async function addExpense(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/expenses`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          title: form.title.trim(),
          amount: form.amount,
          category: form.category
        })
      });

      if (!response.ok) {
        throw new Error("Failed to add expense");
      }

      setForm(initialForm);
      await fetchData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteExpense(id) {
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/expenses/${id}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        throw new Error("Failed to delete expense");
      }

      await fetchData();
    } catch (err) {
      setError(err.message);
    }
  }

  function formatMoney(value) {
    return `Rs. ${Number(value || 0).toLocaleString(
      "en-LK",
      { minimumFractionDigits: 2, maximumFractionDigits: 2 }
    )}`;
  }

  const total = Number(summary?.total_spending || 0);
  const categories = summary?.categories || [];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><Wallet size={23} /></div>
          <span>SpendWise</span>
        </div>

        <div className="sidebar-label">WORKSPACE</div>
        <div className="nav-item active">
          <Wallet size={19} />
          Overview
        </div>

        <div className="sidebar-bottom">
          <span className="status-dot" />
          Expense Tracker API
        </div>
      </aside>

      <main className="main-content">
        <header className="page-header">
          <div>
            <p className="eyebrow">PERSONAL FINANCE</p>
            <h1>Expense Overview</h1>
            <p className="subtitle">
              Track your spending and stay in control.
            </p>
          </div>

          <button
            className="refresh-button"
            onClick={fetchData}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </header>

        {error && (
          <div className="error-banner">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        <section className="stats-grid">
          <div className="stat-card primary-stat">
            <div className="stat-top">
              <span>Total Spending</span>
              <TrendingUp size={20} />
            </div>
            <div className="stat-value">
              {formatMoney(summary?.total_spending)}
            </div>
            <p>All recorded expenses</p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Total Transactions</span>
              <Receipt size={20} />
            </div>
            <div className="stat-value">
              {summary?.expense_count ?? 0}
            </div>
            <p>Expenses recorded</p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Categories Used</span>
              <Wallet size={20} />
            </div>
            <div className="stat-value">
              {categories.length}
            </div>
            <p>Spending categories</p>
          </div>
        </section>

        <section className="content-grid">
          <div className="panel">
            <div className="panel-heading">
              <div>
                <h2>Add New Expense</h2>
                <p>Record a new transaction</p>
              </div>
              <Plus size={20} />
            </div>

            <form onSubmit={addExpense} className="expense-form">
              <label htmlFor="title">Description</label>
              <input
                id="title"
                type="text"
                placeholder="e.g. Lunch at cafe"
                maxLength={100}
                required
                value={form.title}
                onChange={(e) => setForm({
                  ...form, title: e.target.value
                })}
              />

              <label htmlFor="amount">Amount (LKR)</label>
              <input
                id="amount"
                type="number"
                min="0.01"
                max="99999999.99"
                step="0.01"
                placeholder="0.00"
                required
                value={form.amount}
                onChange={(e) => setForm({
                  ...form, amount: e.target.value
                })}
              />

              <label htmlFor="category">Category</label>
              <select
                id="category"
                value={form.category}
                onChange={(e) => setForm({
                  ...form, category: e.target.value
                })}
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>

              <button
                className="submit-button"
                type="submit"
                disabled={saving}
              >
                <Plus size={18} />
                {saving ? "Saving..." : "Add Expense"}
              </button>
            </form>
          </div>

          <div className="panel">
            <div className="panel-heading">
              <div>
                <h2>Spending by Category</h2>
                <p>Where your money goes</p>
              </div>
            </div>

            {categories.length === 0 ? (
              <div className="empty-state">
                No category data yet.
              </div>
            ) : (
              <div className="category-list">
                {categories.map((category) => {
                  const percentage = total > 0
                    ? Number(category.total) / total * 100
                    : 0;

                  return (
                    <div
                      key={category.category}
                      className="category-item"
                    >
                      <div className="category-heading">
                        <span>{category.category}</span>
                        <strong>
                          {formatMoney(category.total)}
                        </strong>
                      </div>

                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>

                      <p>
                        {percentage.toFixed(1)}% of total spending
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="panel transactions-panel">
          <div className="panel-heading">
            <div>
              <h2>Recent Expenses</h2>
              <p>Your recorded transactions</p>
            </div>
            <span className="count-pill">
              {expenses.length} records
            </span>
          </div>

          {loading ? (
            <div className="empty-state">
              Loading expenses...
            </div>
          ) : expenses.length === 0 ? (
            <div className="empty-state">
              No expenses recorded yet.
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="expenses-table">
                <thead>
                  <tr>
                    <th>Description</th>
                    <th>Category</th>
                    <th>Amount</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {[...expenses].reverse().map((expense) => (
                    <tr key={expense.id}>
                      <td className="expense-title">
                        {expense.title}
                      </td>
                      <td>
                        <span className="category-pill">
                          {expense.category}
                        </span>
                      </td>
                      <td className="amount-cell">
                        {formatMoney(expense.amount)}
                      </td>
                      <td>
                        <button
                          className="delete-button"
                          title="Delete expense"
                          aria-label={`Delete ${expense.title}`}
                          onClick={() => deleteExpense(expense.id)}
                        >
                          <Trash2 size={17} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="footer">
          SpendWise Â· Powered by FastAPI and SQLite
        </footer>
      </main>
    </div>
  );
}

export default App;
