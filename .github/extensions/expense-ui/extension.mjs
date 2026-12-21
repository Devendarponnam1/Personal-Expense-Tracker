import { createServer } from "node:http";
import { joinSession, createCanvas } from "@microsoft/copilot-sdk/extension";
import manifest from "./extension.json" with { type: "json" };
import { renderHtml } from "./renderer.mjs";

const servers = new Map();
const states = new Map();

const defaultExpenses = [
  { id: 1, name: "Grocery run", amount: 84.20, category: "Food", date: "Dec 20", paymode: "Credit card" },
  { id: 2, name: "Apartment rent", amount: 1240, category: "Rent", date: "Dec 18", paymode: "Bank transfer" },
  { id: 3, name: "Internet", amount: 65, category: "Other", date: "Dec 16", paymode: "Debit card" },
  { id: 4, name: "Cinema", amount: 32.50, category: "Entertainment", date: "Dec 14", paymode: "ePayment" },
  { id: 5, name: "Freelance tools", amount: 119, category: "Business", date: "Dec 12", paymode: "Credit card" },
];

function cloneDefaultState() {
  return { expenses: defaultExpenses.map((expense) => ({ ...expense })), limit: 3000 };
}

function getState(instanceId) {
  if (!states.has(instanceId)) states.set(instanceId, cloneDefaultState());
  return states.get(instanceId);
}

function summarize(state) {
  const spent = state.expenses.reduce((total, expense) => total + Number(expense.amount), 0);
  const remaining = Math.max(0, state.limit - spent);
  const categoryTotals = state.expenses.reduce((totals, expense) => {
    totals[expense.category] = (totals[expense.category] || 0) + Number(expense.amount);
    return totals;
  }, {});
  return { spent, remaining, limit: state.limit, expenseCount: state.expenses.length, categoryTotals };
}

function json(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function startServer(instanceId) {
  const state = getState(instanceId);
  const server = createServer(async (req, res) => {
    if (req.url === "/api/state" && req.method === "GET") {
      json(res, 200, { ...summarize(state), expenses: state.expenses });
      return;
    }
    if (req.url === "/api/expense" && req.method === "POST") {
      try {
        const body = await readJson(req);
        if (!body.name || !Number.isFinite(Number(body.amount)) || Number(body.amount) <= 0) {
          json(res, 400, { error: "Name and a positive amount are required." });
          return;
        }
        const expense = {
          id: Date.now(),
          name: String(body.name).trim().slice(0, 80),
          amount: Number(body.amount),
          category: String(body.category || "Other"),
          paymode: String(body.paymode || "Card"),
          date: String(body.date || "Today"),
        };
        state.expenses.unshift(expense);
        json(res, 201, { expense, summary: summarize(state) });
      } catch {
        json(res, 400, { error: "Invalid request." });
      }
      return;
    }
    if (req.url === "/api/reset" && req.method === "POST") {
      const reset = cloneDefaultState();
      state.expenses = reset.expenses;
      state.limit = reset.limit;
      json(res, 200, { ...summarize(state), expenses: state.expenses });
      return;
    }
    if (req.url === "/" && req.method === "GET") {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.end(renderHtml());
      return;
    }
    json(res, 404, { error: "Not found" });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  return { server, url: `http://127.0.0.1:${port}/` };
}

const actionHandlers = {
  get_summary: async (ctx) => summarize(getState(ctx.instanceId)),
  reset_demo: async (ctx) => {
    states.set(ctx.instanceId, cloneDefaultState());
    return summarize(getState(ctx.instanceId));
  },
};

const [declaration] = manifest.canvases;

await joinSession({
  canvases: {
    definitions: [
      createCanvas({
        ...declaration,
        actions: declaration.actions?.map((action) => {
          const handler = Object.hasOwn(actionHandlers, action.name)
            ? actionHandlers[action.name]
            : undefined;
          if (typeof handler !== "function") {
            throw new Error(`No handler for action "${action.name}" declared in extension.json`);
          }
          return { ...action, handler };
        }),
        open: async (ctx) => {
          let entry = servers.get(ctx.instanceId);
          if (!entry) {
            entry = await startServer(ctx.instanceId);
            servers.set(ctx.instanceId, entry);
          }
          return { title: declaration.displayName, url: entry.url };
        },
        onClose: async (ctx) => {
          const entry = servers.get(ctx.instanceId);
          if (entry) {
            servers.delete(ctx.instanceId);
            states.delete(ctx.instanceId);
            await new Promise((resolve) => entry.server.close(() => resolve()));
          }
        },
      }),
    ],
  },
});
