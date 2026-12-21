(() => {
  "use strict";

  const csrfToken = document.querySelector('meta[name="csrf-token"]').content;
  const username = document.body.dataset.username || "there";
  const currency = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });
  const state = { period: "month", expenses: [], editingId: null, requestInProgress: false };
  const palette = ["#317b53", "#8ba98f", "#d2a35f", "#98a9b5", "#9b84aa", "#d37b63"];
  const elements = {
    totalSpent: document.getElementById("totalSpent"),
    monthlyBudget: document.getElementById("monthlyBudget"),
    remaining: document.getElementById("remaining"),
    expenseCount: document.getElementById("expenseCount"),
    budgetMessage: document.getElementById("budgetMessage"),
    weeklyChart: document.getElementById("weeklyChart"),
    categoryDonut: document.getElementById("categoryDonut"),
    categoryTotal: document.getElementById("categoryTotal"),
    categoryLegend: document.getElementById("categoryLegend"),
    categorySubtitle: document.getElementById("categorySubtitle"),
    expenseRows: document.getElementById("expenseRows"),
    emptyState: document.getElementById("emptyState"),
    lastUpdated: document.getElementById("lastUpdated"),
    syncStatus: document.getElementById("syncStatus"),
    expenseModal: document.getElementById("expenseModal"),
    budgetModal: document.getElementById("budgetModal"),
    expenseForm: document.getElementById("expenseForm"),
    budgetForm: document.getElementById("budgetForm"),
    assistantAnswer: document.getElementById("assistantAnswer"),
  };

  async function api(url, options = {}) {
    const headers = new Headers(options.headers || {});
    headers.set("X-CSRF-Token", csrfToken);
    if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    const response = await fetch(url, { ...options, headers, credentials: "same-origin" });
    if (response.status === 401) {
      window.location.assign("/login");
      throw new Error("Please sign in again.");
    }
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || "That request could not be completed.");
    return payload;
  }

  function formatMoney(value) {
    return currency.format(Number(value) || 0);
  }

  function localDateTimeValue(date = new Date()) {
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
  }

  function displayDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? value
      : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(date);
  }

  function showToast(message, isError = false) {
    const toast = document.createElement("div");
    toast.className = isError ? "toast error" : "toast";
    toast.setAttribute("role", isError ? "alert" : "status");
    toast.textContent = message;
    document.getElementById("toastRegion").append(toast);
    window.setTimeout(() => toast.remove(), 3500);
  }

  function setDialog(dialog, open) {
    dialog.hidden = !open;
    document.body.classList.toggle("dialog-open", open);
    if (open) dialog.querySelector("input, select, button")?.focus();
  }

  function makeCell(text, className = "") {
    const cell = document.createElement("td");
    if (className) cell.className = className;
    cell.textContent = text;
    return cell;
  }

  function renderExpenses() {
    const term = document.getElementById("searchInput").value.trim().toLocaleLowerCase();
    const rows = state.expenses.filter((expense) => !term || expense.name.toLocaleLowerCase().includes(term));
    elements.expenseRows.replaceChildren();
    elements.emptyState.hidden = rows.length > 0;
    if (!rows.length) {
      elements.emptyState.querySelector("strong").textContent = term ? "No matching expenses" : "No expenses yet";
      elements.emptyState.querySelector("p").textContent = term
        ? "Try a different search term."
        : "Add your first expense to start seeing where your money goes.";
      return;
    }

    for (const expense of rows) {
      const row = document.createElement("tr");
      const nameCell = document.createElement("td");
      const nameWrap = document.createElement("div");
      nameWrap.className = "expense-cell";
      const symbol = document.createElement("span");
      symbol.className = "expense-symbol";
      symbol.textContent = expense.category === "Food" ? "⌂" : "₹";
      const name = document.createElement("span");
      name.className = "expense-name";
      name.textContent = expense.name;
      name.title = expense.name;
      nameWrap.append(symbol, name);
      nameCell.append(nameWrap);
      row.append(nameCell);

      const categoryCell = document.createElement("td");
      const pill = document.createElement("span");
      pill.className = "category-pill";
      pill.textContent = expense.category;
      categoryCell.append(pill);
      row.append(categoryCell);
      row.append(makeCell(displayDate(expense.spent_at)));
      row.append(makeCell(expense.payment_mode));
      row.append(makeCell("-" + formatMoney(expense.amount), "align-right amount-cell"));

      const actionCell = document.createElement("td");
      const actions = document.createElement("div");
      actions.className = "row-actions";
      const editButton = document.createElement("button");
      editButton.className = "row-action";
      editButton.type = "button";
      editButton.textContent = "✎";
      editButton.setAttribute("aria-label", "Edit " + expense.name);
      editButton.addEventListener("click", () => openExpenseDialog(expense));
      const deleteButton = document.createElement("button");
      deleteButton.className = "row-action delete";
      deleteButton.type = "button";
      deleteButton.textContent = "×";
      deleteButton.setAttribute("aria-label", "Delete " + expense.name);
      deleteButton.addEventListener("click", () => deleteExpense(expense));
      actions.append(editButton, deleteButton);
      actionCell.append(actions);
      row.append(actionCell);
      elements.expenseRows.append(row);
    }
  }

  function renderCategories(categories) {
    const entries = Object.entries(categories).filter(([, amount]) => amount > 0).sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((sum, [, amount]) => sum + amount, 0);
    elements.categoryTotal.textContent = formatMoney(total);
    elements.categorySubtitle.textContent = state.period === "today" ? "Today" : state.period === "year" ? "This year" : "This month";
    let angle = 0;
    const gradient = entries.map(([, amount], index) => {
      const next = angle + (amount / (total || 1)) * 360;
      const segment = `${palette[index % palette.length]} ${angle}deg ${next}deg`;
      angle = next;
      return segment;
    });
    elements.categoryDonut.style.background = gradient.length
      ? `conic-gradient(${gradient.join(", ")})`
      : "#edf1ed";
    elements.categoryLegend.replaceChildren();
    if (!entries.length) {
      const empty = document.createElement("span");
      empty.className = "muted";
      empty.textContent = "No spending yet";
      elements.categoryLegend.append(empty);
      return;
    }
    for (const [index, [name, amount]] of entries.entries()) {
      const item = document.createElement("div");
      item.className = "legend-item";
      const dot = document.createElement("span");
      dot.className = "legend-dot";
      dot.style.backgroundColor = palette[index % palette.length];
      const label = document.createElement("span");
      label.textContent = name;
      const value = document.createElement("span");
      value.className = "legend-value";
      value.textContent = formatMoney(amount);
      item.append(dot, label, value);
      elements.categoryLegend.append(item);
    }
  }

  function renderWeek(days) {
    elements.weeklyChart.replaceChildren();
    const max = Math.max(...days.map((day) => day.amount), 1);
    const todayLabel = new Intl.DateTimeFormat("en", { weekday: "short" }).format(new Date());
    for (const day of days) {
      const column = document.createElement("div");
      column.className = "chart-column";
      const value = document.createElement("span");
      value.className = "chart-value";
      value.textContent = day.amount > 0 ? formatMoney(day.amount) : "";
      const track = document.createElement("div");
      track.className = "chart-bar-track";
      const bar = document.createElement("div");
      bar.className = day.label === todayLabel ? "chart-bar today" : "chart-bar";
      bar.style.height = `${day.amount ? Math.max(5, (day.amount / max) * 100) : 3}%`;
      bar.title = `${day.label}: ${formatMoney(day.amount)}`;
      track.append(bar);
      const label = document.createElement("span");
      label.className = "chart-day";
      label.textContent = day.label;
      column.append(value, track, label);
      elements.weeklyChart.append(column);
    }
  }

  async function refreshDashboard(showErrors = false) {
    if (state.requestInProgress || document.hidden) return;
    state.requestInProgress = true;
    try {
      const data = await api(`/api/dashboard?period=${encodeURIComponent(state.period)}`);
      state.expenses = data.expenses;
      elements.totalSpent.textContent = formatMoney(data.spent);
      elements.monthlyBudget.textContent = formatMoney(data.budget);
      elements.remaining.textContent = formatMoney(data.remaining);
      elements.expenseCount.textContent = `${data.expense_count} ${data.expense_count === 1 ? "transaction" : "transactions"} in this period`;
      elements.budgetMessage.textContent = data.remaining <= 0 ? "You’ve reached your budget this month" : "Available to spend this month";
      renderWeek(data.week);
      renderCategories(data.categories);
      renderExpenses();
      const updated = new Date(data.updated_at);
      elements.lastUpdated.textContent = `Updated ${new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(updated)}`;
      elements.syncStatus.textContent = "Live updates on";
    } catch (error) {
      elements.syncStatus.textContent = "Reconnecting…";
      if (showErrors) showToast(error.message, true);
    } finally {
      state.requestInProgress = false;
    }
  }

  function openExpenseDialog(expense = null) {
    state.editingId = expense?.id ?? null;
    elements.expenseForm.reset();
    elements.expenseForm.elements.name.value = expense?.name || "";
    elements.expenseForm.elements.amount.value = expense?.amount ?? "";
    elements.expenseForm.elements.category.value = expense?.category || "Food";
    elements.expenseForm.elements.payment_mode.value = expense?.payment_mode || "Cash";
    elements.expenseForm.elements.spent_at.value = expense
      ? localDateTimeValue(new Date(expense.spent_at))
      : localDateTimeValue();
    document.getElementById("expenseModalTitle").textContent = expense ? "Edit expense" : "Add expense";
    document.getElementById("saveExpenseButton").textContent = expense ? "Save changes" : "Save expense";
    setDialog(elements.expenseModal, true);
  }

  async function deleteExpense(expense) {
    if (!window.confirm(`Delete "${expense.name}"? This cannot be undone.`)) return;
    try {
      await api(`/api/expenses/${expense.id}`, { method: "DELETE" });
      showToast("Expense deleted.");
      await refreshDashboard();
    } catch (error) {
      showToast(error.message, true);
    }
  }

  document.getElementById("addExpenseButton").addEventListener("click", () => openExpenseDialog());
  document.getElementById("emptyAddButton").addEventListener("click", () => openExpenseDialog());
  document.getElementById("searchInput").addEventListener("input", renderExpenses);
  document.getElementById("exportButton").addEventListener("click", () => window.location.assign("/api/export.csv"));
  document.getElementById("editBudgetButton").addEventListener("click", async () => {
    try {
      const data = await api("/api/budget");
      elements.budgetForm.elements.monthly_budget.value = data.monthly_budget;
      setDialog(elements.budgetModal, true);
    } catch (error) {
      showToast(error.message, true);
    }
  });
  document.querySelectorAll(".period-button").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelector(".period-button.active")?.classList.remove("active");
      button.classList.add("active");
      state.period = button.dataset.period;
      refreshDashboard(true);
    });
  });
  document.querySelectorAll("[data-close-modal]").forEach((button) => {
    button.addEventListener("click", () => {
      setDialog(elements.expenseModal, false);
      setDialog(elements.budgetModal, false);
    });
  });
  [elements.expenseModal, elements.budgetModal].forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) setDialog(dialog, false);
    });
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setDialog(elements.expenseModal, false);
      setDialog(elements.budgetModal, false);
    }
  });

  elements.expenseForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(elements.expenseForm);
    const payload = Object.fromEntries(formData.entries());
    const endpoint = state.editingId ? `/api/expenses/${state.editingId}` : "/api/expenses";
    const method = state.editingId ? "PUT" : "POST";
    const saveButton = document.getElementById("saveExpenseButton");
    saveButton.disabled = true;
    try {
      await api(endpoint, { method, body: JSON.stringify(payload) });
      setDialog(elements.expenseModal, false);
      showToast(state.editingId ? "Expense updated." : "Expense added.");
      state.editingId = null;
      await refreshDashboard();
    } catch (error) {
      showToast(error.message, true);
    } finally {
      saveButton.disabled = false;
    }
  });

  elements.budgetForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const budget = Number(elements.budgetForm.elements.monthly_budget.value);
    try {
      await api("/api/budget", {
        method: "PUT",
        body: JSON.stringify({ monthly_budget: budget }),
      });
      setDialog(elements.budgetModal, false);
      showToast("Monthly budget saved.");
      await refreshDashboard();
    } catch (error) {
      showToast(error.message, true);
    }
  });

  document.getElementById("assistantForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = document.getElementById("assistantQuestion");
    const button = document.getElementById("askAssistantButton");
    const answer = elements.assistantAnswer;
    answer.hidden = false;
    answer.textContent = "Thinking…";
    button.disabled = true;
    try {
      const result = await api("/api/assistant", {
        method: "POST",
        body: JSON.stringify({ question: input.value.trim() }),
      });
      answer.textContent = result.answer;
    } catch (error) {
      answer.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  document.getElementById("menuToggle").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("sidebar-open");
  });
  document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".nav-link.active").forEach((active) => active.classList.remove("active"));
      link.classList.add("active");
      document.getElementById("sidebar").classList.remove("sidebar-open");
    });
  });
  document.getElementById("userAvatar").textContent = username.slice(0, 1);
  refreshDashboard(true);
  window.setInterval(() => refreshDashboard(), 5000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refreshDashboard();
  });
})();
