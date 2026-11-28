// Expense & Budget Visualizer — app logic

// ─── StorageModule ────────────────────────────────────────────────────────────
// Manages the in-memory transaction array and its localStorage mirror.

const StorageModule = (() => {
  const STORAGE_KEY = "expense_transactions";
  let transactions = [];

  /** Show a persistent banner warning that storage is unavailable. */
  function showStorageBanner() {
    const banner = document.getElementById("storage-error-banner");
    if (banner) {
      banner.hidden = false;
    }
  }

  /**
   * Reads and JSON-parses the stored transaction list.
   * On parse failure, clears the corrupted key and returns [].
   * Also populates the in-memory array.
   * @returns {Object[]}
   */
  function load() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      transactions = [];
      return transactions;
    }
    try {
      transactions = JSON.parse(raw);
      if (!Array.isArray(transactions)) {
        transactions = [];
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      transactions = [];
      localStorage.removeItem(STORAGE_KEY);
    }
    return transactions;
  }

  /**
   * JSON-stringifies the array and writes it to localStorage.
   * Shows a persistent banner if the write fails (e.g. quota exceeded).
   * @param {Object[]} txList
   */
  function save(txList) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(txList));
    } catch {
      showStorageBanner();
    }
  }

  /**
   * Appends a transaction to the in-memory array and persists it.
   * @param {Object} tx
   */
  function addTransaction(tx) {
    transactions.push(tx);
    save(transactions);
  }

  /**
   * Removes the transaction with the given id from the in-memory array and
   * persists the result. If no match exists the array is left unchanged.
   * @param {string} id
   */
  function deleteTransaction(id) {
    const next = transactions.filter((tx) => tx.id !== id);
    if (next.length === transactions.length) return; // no-op: id not found
    transactions = next;
    save(transactions);
  }

  /**
   * Returns the current in-memory transaction array.
   * @returns {Object[]}
   */
  function getAll() {
    return transactions;
  }

  return { load, save, addTransaction, deleteTransaction, getAll };
})();

// ─── Validator ────────────────────────────────────────────────────────────────
// Pure validation logic for Input_Form fields before a transaction is saved.

const Validator = (() => {
  const VALID_CATEGORIES = ["Food", "Transport", "Fun"];

  /**
   * Validates form input before a transaction is committed.
   * @param {{ name: string, amount: any, category: string }} fields
   * @returns {{ valid: boolean, errors: { name?: string, amount?: string, category?: string } }}
   */
  function validate({ name, amount, category }) {
    const errors = {};

    if (typeof name !== "string" || name.trim() === "") {
      errors.name = "Item name is required.";
    }

    const numericAmount = Number(amount);
    if (!isFinite(numericAmount) || numericAmount <= 0) {
      errors.amount = "Amount must be a number greater than zero.";
    }

    if (!VALID_CATEGORIES.includes(category)) {
      errors.category = "Category must be one of: Food, Transport, or Fun.";
    }

    return { valid: Object.keys(errors).length === 0, errors };
  }

  return { validate };
})();

// ─── UIModule ─────────────────────────────────────────────────────────────────
// Owns DOM queries and rendering logic. Called after every state change.

const UIModule = (() => {
  /**
   * Clears the transaction list container and re-renders one row per
   * transaction showing Item_Name, Amount, and Category. Each row includes
   * a delete button with the transaction ID stored in a `data-id` attribute.
   * @param {Object[]} transactions
   */
  function renderList(transactions) {
    const list = document.getElementById("transaction-list");
    if (!list) return;

    // Clear current rows
    list.innerHTML = "";

    transactions.forEach((tx) => {
      const li = document.createElement("li");
      li.className = "transaction-item";

      const info = document.createElement("span");
      info.className = "transaction-info";
      info.textContent = `${tx.name} — $${Number(tx.amount).toFixed(2)} (${tx.category})`;

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "delete-btn";
      deleteBtn.textContent = "Delete";
      deleteBtn.dataset.id = tx.id;

      li.appendChild(info);
      li.appendChild(deleteBtn);
      list.appendChild(li);
    });
  }

  /**
   * Sums all transaction amounts and updates the balance display element.
   * Displays 0 when the transactions array is empty.
   * @param {Object[]} transactions
   */
  function renderBalance(transactions) {
    const balanceEl = document.getElementById("balance-amount");
    if (!balanceEl) return;

    const total = transactions.reduce((sum, tx) => sum + Number(tx.amount), 0);
    balanceEl.textContent = total.toFixed(2);
  }

  /**
   * Places inline error messages beneath each offending form field.
   * @param {{ name?: string, amount?: string, category?: string }} errors
   */
  function showErrors(errors) {
    const nameError     = document.getElementById("item-name-error");
    const amountError   = document.getElementById("amount-error");
    const categoryError = document.getElementById("category-error");

    if (nameError)     nameError.textContent     = errors.name     ?? "";
    if (amountError)   amountError.textContent   = errors.amount   ?? "";
    if (categoryError) categoryError.textContent = errors.category ?? "";
  }

  /**
   * Clears all inline error messages from beneath the form fields.
   */
  function clearErrors() {
    const nameError     = document.getElementById("item-name-error");
    const amountError   = document.getElementById("amount-error");
    const categoryError = document.getElementById("category-error");

    if (nameError)     nameError.textContent     = "";
    if (amountError)   amountError.textContent   = "";
    if (categoryError) categoryError.textContent = "";
  }

  /**
   * Resets all Input_Form fields to their default empty/unselected state.
   */
  function resetForm() {
    const nameInput     = document.getElementById("item-name");
    const amountInput   = document.getElementById("amount");
    const categoryInput = document.getElementById("category");

    if (nameInput)     nameInput.value     = "";
    if (amountInput)   amountInput.value   = "";
    if (categoryInput) categoryInput.value = "";
  }

  return { renderList, renderBalance, showErrors, clearErrors, resetForm };
})();

// ─── Category color map ───────────────────────────────────────────────────────
// Used by ChartModule to assign consistent colors to each category.

const CATEGORY_COLORS = {
  Food:      "#FF6384",
  Transport: "#36A2EB",
  Fun:       "#FFCE56",
};

// ─── ChartModule ──────────────────────────────────────────────────────────────
// Wraps the Chart.js instance. Owns a single <canvas> reference and replaces
// chart data on each update.

const ChartModule = (() => {
  let chart = null; // holds the Chart.js instance once initialised

  /**
   * Creates the Chart.js pie chart instance on the given canvas element.
   * If Chart.js failed to load from CDN, replaces the canvas with a fallback
   * message and returns early.
   * @param {string} canvasId — id of the <canvas> element in the DOM
   */
  function init(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    // Chart.js unavailable (CDN failed to load)
    if (typeof window.Chart === "undefined") {
      const msg = document.createElement("p");
      msg.id = "chart-unavailable";
      msg.textContent = "Chart unavailable — could not load Chart.js";
      canvas.parentNode.replaceChild(msg, canvas);
      return;
    }

    chart = new window.Chart(canvas, {
      type: "pie",
      data: {
        labels:   [],
        datasets: [
          {
            data:            [],
            backgroundColor: [],
          },
        ],
      },
      options: {
        plugins: {
          legend: {
            display:  true,
            position: "bottom",
          },
        },
      },
    });
  }

  /**
   * Aggregates transaction amounts by category, then updates the chart.
   * Only categories with at least one transaction appear as segments.
   * When the array is empty the chart reverts to an empty/placeholder state.
   * @param {Object[]} transactions
   */
  function update(transactions) {
    if (!chart) return;

    // Aggregate amounts per category
    const totals = {};
    for (const tx of transactions) {
      totals[tx.category] = (totals[tx.category] ?? 0) + Number(tx.amount);
    }

    // Build parallel arrays of labels, values, and colors — only non-zero categories
    const labels          = [];
    const data            = [];
    const backgroundColors = [];

    for (const [category, color] of Object.entries(CATEGORY_COLORS)) {
      if (totals[category] > 0) {
        labels.push(category);
        data.push(totals[category]);
        backgroundColors.push(color);
      }
    }

    chart.data.labels                        = labels;
    chart.data.datasets[0].data             = data;
    chart.data.datasets[0].backgroundColor  = backgroundColors;
    chart.update();
  }

  return { init, update };
})();

// ─── Initialization ───────────────────────────────────────────────────────────
// Wires all modules together on DOMContentLoaded.

document.addEventListener("DOMContentLoaded", () => {
  // 7.1 — Populate in-memory state and render initial UI
  StorageModule.load();
  UIModule.renderList(StorageModule.getAll());
  UIModule.renderBalance(StorageModule.getAll());
  ChartModule.init("expenseChart");
  ChartModule.update(StorageModule.getAll());

  // 7.2 — Form submit: validate → add transaction → refresh UI
  const form = document.getElementById("expense-form");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();

      const name     = document.getElementById("item-name")?.value ?? "";
      const amount   = document.getElementById("amount")?.value ?? "";
      const category = document.getElementById("category")?.value ?? "";

      UIModule.clearErrors();
      const { valid, errors } = Validator.validate({ name, amount, category });

      if (!valid) {
        UIModule.showErrors(errors);
        return;
      }

      const tx = {
        id:       crypto.randomUUID(),
        name:     name.trim(),
        amount:   Number(amount),
        category,
      };

      StorageModule.addTransaction(tx);
      UIModule.renderList(StorageModule.getAll());
      UIModule.renderBalance(StorageModule.getAll());
      ChartModule.update(StorageModule.getAll());
      UIModule.resetForm();
    });
  }

  // 7.3 — List click (event delegation): identify delete buttons by data-id
  const list = document.getElementById("transaction-list");
  if (list) {
    list.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-id]");
      if (!btn) return;

      const id = btn.dataset.id;
      StorageModule.deleteTransaction(id);
      UIModule.renderList(StorageModule.getAll());
      UIModule.renderBalance(StorageModule.getAll());
      ChartModule.update(StorageModule.getAll());
    });
  }
});
