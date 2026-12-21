export function renderHtml() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#f4f6f8">
  <title>Expense Tracker Dashboard</title>
  <style>
    :root {
      --status-bar-color: #f4f6f8;
      --ink: var(--text-color-default, #17211b);
      --muted: var(--text-color-muted, #758078);
      --surface: var(--background-color-default, #ffffff);
      --line: var(--border-color-default, #e7ebe8);
      --green: #2f7d57;
      --green-dark: #1f6141;
      --green-soft: #edf5f0;
      --cream: #f7f4ed;
      --orange: #e79a62;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      background: #f4f6f8;
      color: var(--ink);
      font-family: var(--font-sans, Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);
      font-size: 14px;
    }
    button, input, select { font: inherit; }
    button { cursor: pointer; }
    .shell { display: grid; grid-template-columns: 220px minmax(0, 1fr); min-height: 100vh; }
    .sidebar { background: #183a2a; color: #fff; padding: 28px 18px; display: flex; flex-direction: column; }
    .brand { display: flex; align-items: center; gap: 11px; font-size: 18px; font-weight: 760; margin: 0 10px 34px; }
    .brand-mark { width: 34px; height: 34px; border-radius: 11px; display: grid; place-items: center; background: #d4eddf; color: #183a2a; }
    .nav { display: grid; gap: 7px; }
    .nav button { border: 0; background: transparent; color: #c7d9cf; border-radius: 10px; text-align: left; padding: 11px 12px; display: flex; gap: 10px; align-items: center; }
    .nav button.active, .nav button:hover { background: rgba(255,255,255,.11); color: #fff; }
    .nav-icon { width: 18px; text-align: center; }
    .profile { margin-top: auto; border-top: 1px solid rgba(255,255,255,.12); padding: 18px 8px 0; display: flex; gap: 10px; align-items: center; }
    .avatar { width: 36px; height: 36px; border-radius: 50%; background: #d6b88b; display: grid; place-items: center; color: #183a2a; font-weight: 800; }
    .profile small { display: block; color: #aebfb5; margin-top: 2px; }
    main { min-width: 0; padding: 26px 32px 36px; }
    .topbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; }
    h1 { margin: 0; font-size: 24px; letter-spacing: -.03em; }
    .top-actions { display: flex; gap: 9px; }
    .icon-button, .primary { height: 40px; border-radius: 10px; border: 1px solid var(--line); background: var(--surface); color: var(--ink); }
    .icon-button { width: 40px; }
    .primary { border: 0; background: var(--green); color: #fff; padding: 0 16px; font-weight: 750; }
    .primary:hover { background: var(--green-dark); }
    .grid { display: grid; grid-template-columns: minmax(0, 1.65fr) minmax(260px, .85fr); gap: 18px; }
    .card { background: var(--surface); border: 1px solid var(--line); border-radius: 16px; box-shadow: 0 8px 26px rgba(27,50,38,.04); }
    .card-head { display: flex; justify-content: space-between; align-items: center; padding: 18px 20px 8px; }
    .card-head h2 { font-size: 15px; margin: 0; }
    .muted { color: var(--muted); }
    .balance { padding: 8px 20px 20px; }
    .balance-row { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; }
    .metric { border-right: 1px solid var(--line); padding: 8px 18px 8px 0; }
    .metric:last-child { border: 0; }
    .metric-label { color: var(--muted); font-size: 12px; margin-bottom: 7px; }
    .metric-value { font-size: 22px; font-weight: 800; letter-spacing: -.03em; }
    .chart { height: 220px; padding: 10px 20px 18px; display: flex; align-items: end; gap: 8px; border-bottom: 1px solid var(--line); }
    .bar-col { flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: end; align-items: center; gap: 7px; }
    .bar { width: 72%; min-height: 18px; border-radius: 7px 7px 3px 3px; background: #cadfd1; transition: height .35s ease; }
    .bar.active { background: var(--green); }
    .bar-label { color: var(--muted); font-size: 11px; }
    .lower { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-top: 18px; }
    .transactions { padding-bottom: 8px; }
    .transaction { display: grid; grid-template-columns: 38px minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 10px 20px; }
    .transaction-icon { width: 38px; height: 38px; border-radius: 10px; background: var(--green-soft); display: grid; place-items: center; color: var(--green); }
    .transaction-name { font-weight: 700; }
    .transaction-meta { color: var(--muted); font-size: 12px; margin-top: 3px; }
    .amount { font-weight: 800; }
    .budget { padding: 8px 20px 20px; }
    .progress-track { height: 9px; border-radius: 999px; background: #edf0ed; overflow: hidden; margin: 18px 0 9px; }
    .progress { height: 100%; width: 54%; background: var(--green); border-radius: inherit; }
    .budget-row { display: flex; justify-content: space-between; color: var(--muted); font-size: 12px; }
    .category-list { display: grid; gap: 12px; margin-top: 18px; }
    .category-row { display: grid; grid-template-columns: 92px 1fr 58px; align-items: center; gap: 9px; }
    .category-name { font-size: 12px; }
    .category-track { height: 7px; border-radius: 999px; background: #edf0ed; overflow: hidden; }
    .category-fill { height: 100%; border-radius: inherit; background: var(--green); }
    .category-value { text-align: right; font-size: 12px; font-weight: 700; }
    .modal-backdrop { position: fixed; inset: 0; background: rgba(16,31,23,.38); display: none; place-items: center; z-index: 20; }
    .modal-backdrop.open { display: grid; }
    .modal { width: min(440px, calc(100vw - 32px)); background: var(--surface); border-radius: 18px; padding: 22px; box-shadow: 0 24px 60px rgba(10,30,18,.24); }
    .modal-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
    .modal h2 { margin: 0; }
    .close { border: 0; background: transparent; font-size: 22px; color: var(--muted); }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    label { display: grid; gap: 7px; font-size: 12px; font-weight: 750; }
    label.full { grid-column: 1 / -1; }
    input, select { width: 100%; height: 42px; border: 1px solid var(--line); border-radius: 9px; padding: 0 11px; background: var(--surface); color: var(--ink); }
    .modal-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 18px; }
    .secondary { height: 40px; border: 1px solid var(--line); background: var(--surface); color: var(--ink); border-radius: 10px; padding: 0 14px; }
    .toast { position: fixed; right: 24px; bottom: 24px; background: #183a2a; color: #fff; border-radius: 10px; padding: 12px 16px; opacity: 0; transform: translateY(12px); transition: .2s; z-index: 30; }
    .toast.show { opacity: 1; transform: translateY(0); }
    @media (max-width: 900px) {
      .shell { grid-template-columns: 76px minmax(0,1fr); }
      .sidebar { padding: 22px 10px; }
      .brand { margin: 0 10px 30px; }
      .brand span:last-child, .nav button span:last-child, .profile div { display: none; }
      .nav button { justify-content: center; }
      main { padding: 22px 18px; }
      .grid, .lower { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="shell">
    <aside class="sidebar">
      <div class="brand"><div class="brand-mark">$</div><span>MyBudget</span></div>
      <nav class="nav">
        <button class="active"><span class="nav-icon">⌂</span><span>Overview</span></button>
        <button><span class="nav-icon">＋</span><span>Add expense</span></button>
        <button><span class="nav-icon">▦</span><span>Transactions</span></button>
        <button><span class="nav-icon">◫</span><span>Reports</span></button>
        <button><span class="nav-icon">⚙</span><span>Settings</span></button>
      </nav>
      <div class="profile"><div class="avatar">JD</div><div><strong>Jordan Doe</strong><small>Personal account</small></div></div>
    </aside>
    <main>
      <header class="topbar">
        <div><h1>Good morning, Jordan</h1></div>
        <div class="top-actions">
          <button class="icon-button" id="resetBtn" title="Reset demo">↻</button>
          <button class="icon-button" title="Notifications">♢</button>
          <button class="primary" id="openModal">＋ Add expense</button>
        </div>
      </header>
      <div class="grid">
        <section class="card">
          <div class="card-head"><h2>Spending overview</h2><span class="muted">December</span></div>
          <div class="balance">
            <div class="balance-row">
              <div class="metric"><div class="metric-label">Total spent</div><div class="metric-value" id="totalSpent">$0</div></div>
              <div class="metric"><div class="metric-label">Monthly budget</div><div class="metric-value" id="monthlyLimit">$0</div></div>
              <div class="metric"><div class="metric-label">Remaining</div><div class="metric-value" id="remaining">$0</div></div>
            </div>
          </div>
          <div class="chart" id="chart"></div>
        </section>
        <section class="card">
          <div class="card-head"><h2>Budget status</h2><span class="muted">This month</span></div>
          <div class="budget">
            <div class="progress-track"><div class="progress" id="progress"></div></div>
            <div class="budget-row"><span id="budgetUsed">0% used</span><span id="budgetLeft">$0 left</span></div>
            <div class="category-list" id="categories"></div>
          </div>
        </section>
      </div>
      <div class="lower">
        <section class="card transactions">
          <div class="card-head"><h2>Recent transactions</h2><button class="secondary" id="viewAll">View all</button></div>
          <div id="transactionList"></div>
        </section>
        <section class="card">
          <div class="card-head"><h2>Quick insight</h2><span class="muted">December</span></div>
          <div style="padding:18px 20px 22px">
            <div style="font-size:34px;line-height:1">↘</div>
            <strong style="display:block;margin-top:10px">Your spending is trending lower</strong>
            <p class="muted" style="line-height:1.6;margin:7px 0 0">You are keeping more of your monthly budget available this month.</p>
          </div>
        </section>
      </div>
    </main>
  </div>
  <div class="modal-backdrop" id="modal">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
      <div class="modal-head"><h2 id="modalTitle">Add expense</h2><button class="close" id="closeModal" aria-label="Close">×</button></div>
      <form id="expenseForm">
        <div class="form-grid">
          <label class="full">Expense name<input name="name" placeholder="e.g. Grocery run" required></label>
          <label>Amount<input name="amount" type="number" min="0.01" step="0.01" placeholder="0.00" required></label>
          <label>Category<select name="category"><option>Food</option><option>Entertainment</option><option>Business</option><option>Rent</option><option>EMI</option><option>Other</option></select></label>
          <label class="full">Payment mode<select name="paymode"><option>Credit card</option><option>Debit card</option><option>Cash</option><option>ePayment</option><option>Bank transfer</option></select></label>
        </div>
        <div class="modal-actions"><button type="button" class="secondary" id="cancelModal">Cancel</button><button type="submit" class="primary">Add expense</button></div>
      </form>
    </div>
  </div>
  <div class="toast" id="toast">Expense added</div>
  <script>
    const money = value => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0}).format(value);
    const modal = document.getElementById("modal");
    const toast = document.getElementById("toast");
    function showToast(message) { toast.textContent = message; toast.classList.add("show"); setTimeout(()=>toast.classList.remove("show"),2200); }
    function openModal() { modal.classList.add("open"); modal.querySelector("input").focus(); }
    function closeModal() { modal.classList.remove("open"); }
    document.getElementById("openModal").addEventListener("click", openModal);
    document.getElementById("closeModal").addEventListener("click", closeModal);
    document.getElementById("cancelModal").addEventListener("click", closeModal);
    modal.addEventListener("click", event => { if (event.target === modal) closeModal(); });
    document.querySelectorAll(".nav button").forEach(button => button.addEventListener("click", () => {
      document.querySelectorAll(".nav button").forEach(item => item.classList.remove("active"));
      button.classList.add("active");
      if (button.textContent.includes("Add expense")) openModal();
    }));
    async function loadState() {
      const state = await fetch("/api/state").then(response => response.json());
      document.getElementById("totalSpent").textContent = money(state.spent);
      document.getElementById("monthlyLimit").textContent = money(state.limit);
      document.getElementById("remaining").textContent = money(state.remaining);
      const used = state.limit ? Math.round(state.spent / state.limit * 100) : 0;
      document.getElementById("progress").style.width = Math.min(100, used) + "%";
      document.getElementById("budgetUsed").textContent = used + "% used";
      document.getElementById("budgetLeft").textContent = money(state.remaining) + " left";
      const chartValues = [42,68,51,82,64,73,57];
      document.getElementById("chart").innerHTML = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((day,index) =>
        '<div class="bar-col"><div class="bar '+(index===3?'active':'')+'" style="height:'+chartValues[index]+'%"></div><div class="bar-label">'+day+'</div></div>'
      ).join("");
      const entries = Object.entries(state.categoryTotals).sort((a,b)=>b[1]-a[1]);
      const max = entries.length ? entries[0][1] : 1;
      document.getElementById("categories").innerHTML = entries.slice(0,5).map(([name,value]) =>
        '<div class="category-row"><span class="category-name">'+name+'</span><div class="category-track"><div class="category-fill" style="width:'+Math.round(value/max*100)+'%"></div></div><span class="category-value">'+money(value)+'</span></div>'
      ).join("");
      document.getElementById("transactionList").innerHTML = state.expenses.slice(0,5).map(expense =>
        '<div class="transaction"><div class="transaction-icon">$</div><div><div class="transaction-name">'+escapeHtml(expense.name)+'</div><div class="transaction-meta">'+expense.category+' · '+expense.date+'</div></div><div class="amount">-'+money(expense.amount)+'</div></div>'
      ).join("");
    }
    function escapeHtml(value) { const node=document.createElement("div"); node.textContent=value; return node.innerHTML; }
    document.getElementById("expenseForm").addEventListener("submit", async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const body = Object.fromEntries(new FormData(form).entries());
      body.amount = Number(body.amount);
      body.date = "Today";
      const response = await fetch("/api/expense", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        showToast("Please enter a valid expense");
        return;
      }
      form.reset();
      closeModal();
      await loadState();
      showToast("Expense added");
    });
    document.getElementById("resetBtn").addEventListener("click", async () => {
      await fetch("/api/reset", { method: "POST" });
      await loadState();
      showToast("Demo reset");
    });
    document.getElementById("viewAll").addEventListener("click", () => showToast("Showing recent transactions"));
    loadState();
  </script>
</body>
</html>`;
}
