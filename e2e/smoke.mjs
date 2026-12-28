#!/usr/bin/env node
/**
 * End-to-end smoke test against a running Ledger server.
 *
 * It drives the app's server-action forms with plain HTTP requests, the way a
 * browser with JavaScript disabled would. This exercises progressive
 * enhancement and the full request path (auth cookie → action → database →
 * render) without needing a headless browser.
 *
 *   npm run build && npm start   # in one terminal
 *   npm run test:e2e             # in another (BASE_URL defaults to :3000)
 */

const base = process.env.BASE_URL ?? "http://localhost:3000";
let cookie = "";
let failures = 0;

const clean = (html) => html.replace(/<!-- -->/g, "");

function check(label, ok) {
  console.log(`${ok ? "✓" : "✗"} ${label}`);
  if (!ok) failures += 1;
}

async function get(path) {
  const res = await fetch(base + path, { headers: { cookie }, redirect: "manual" });
  return { status: res.status, location: res.headers.get("location"), html: clean(await res.text()) };
}

function findForm(html, predicate) {
  return html
    .split("<form")
    .slice(1)
    .map((chunk) => chunk.split("</form>")[0])
    .find(predicate);
}

/** Copies a form's hidden inputs (including Next's action ids) into a FormData. */
function hiddenFields(form) {
  const body = new FormData();
  for (const [input] of form.matchAll(/<input[^>]*type="hidden"[^>]*>/g)) {
    const name = input.match(/name="([^"]+)"/)?.[1];
    const value = input.match(/value="([^"]*)"/)?.[1] ?? "";
    if (name) body.append(name, value.replaceAll("&quot;", '"').replaceAll("&amp;", "&"));
  }
  return body;
}

async function post(path, body) {
  const res = await fetch(base + path, {
    method: "POST",
    body,
    headers: { cookie, origin: base },
    redirect: "manual",
  });
  const setCookie = res.headers.get("set-cookie");
  if (setCookie) cookie = setCookie.split(";")[0];
  return { status: res.status, location: res.headers.get("location"), html: clean(await res.text()) };
}

/** Loads `path`, finds the form matching `predicate`, fills `fields`, and submits it. */
async function submit(path, predicate, fields) {
  const { html } = await get(path);
  const form = findForm(html, predicate);
  if (!form) throw new Error(`No matching form on ${path}`);
  const body = hiddenFields(form);
  for (const [key, value] of Object.entries(fields)) body.append(key, value);
  return post(path, body);
}

const has = (text) => (form) => form.includes(text);

// --- Auth -------------------------------------------------------------------

const anonymous = await get("/");
check("anonymous visitors are redirected to /login", anonymous.status === 307 && anonymous.location?.includes("/login"));

const email = `smoke-${Date.now()}@example.com`;
const registered = await submit("/register", has('name="email"'), {
  name: "Smoke Test",
  email,
  password: "smoke-test-password",
});
check("registering redirects to the dashboard", registered.status === 303);
check("registering starts a session", cookie.startsWith("ledger_session="));
check("the dashboard greets the user", (await get("/")).html.includes("Smoke Test"));

// --- Transactions -----------------------------------------------------------

const txFields = { kind: "expense", occurredOn: "2026-03-10", categoryId: "" };

const invalid = await submit("/transactions/new", has('name="amount"'), {
  ...txFields,
  amount: "-5",
  description: "Invalid",
});
check("an invalid amount shows a validation error", invalid.html.includes("Enter a positive amount"));

const created = await submit("/transactions/new", has('name="amount"'), {
  ...txFields,
  amount: "42.50",
  description: "Smoke groceries",
});
check("adding a transaction redirects to its month", created.location?.includes("month=2026-03") ?? false);

const list = await get("/transactions?month=2026-03");
check("the transaction is listed", list.html.includes("Smoke groceries") && list.html.includes("$42.50"));

const id = list.html.match(/\/transactions\/([0-9a-f-]{36})\/edit/)?.[1];
await submit(`/transactions/${id}/edit`, has('name="amount"'), {
  ...txFields,
  amount: "99",
  description: "Smoke edited",
});
check("editing saves changes", (await get("/transactions?month=2026-03")).html.includes("Smoke edited"));

await submit(`/transactions/${id}/edit`, has("Delete"), {});
check("deleting removes the transaction", !(await get("/transactions?month=2026-03")).html.includes("Smoke edited"));

// --- Categories & budgets ---------------------------------------------------

await submit("/categories", has('name="kind"'), { name: "Pets", kind: "expense", color: "#ff8800" });
const duplicate = await submit("/categories", has('name="kind"'), { name: "pets", kind: "expense", color: "#ff8800" });
check("duplicate category names are rejected", duplicate.html.includes("already exists"));

const budgetsPage = await get("/budgets");
const groceries = findForm(budgetsPage.html, (f) => f.includes("Groceries") && f.includes('name="categoryId"'));
const categoryId = groceries?.match(/name="categoryId" value="([^"]+)"/)?.[1];
await submit("/budgets", has(`value="${categoryId}"`), { amount: "400" });
check("setting a budget shows progress", (await get("/budgets")).html.includes("spent of $400.00"));

// --- CSV --------------------------------------------------------------------

const importPage = await get("/transactions/import");
const importBody = hiddenFields(findForm(importPage.html, has('name="file"')));
const csv = "date,type,amount,category,description\n2026-05-01,expense,12.34,Snacks,Chips\n2026-05-02,expense,oops,,Broken\n";
importBody.append("file", new Blob([csv], { type: "text/csv" }), "import.csv");
const imported = await post("/transactions/import", importBody);
check("CSV import adds valid rows", imported.html.includes("Imported 1 transaction"));
check("CSV import reports invalid rows", imported.html.includes("Line 3"));

const exported = await fetch(`${base}/transactions/export?month=2026-05`, { headers: { cookie } });
check("CSV export includes imported data", (await exported.text()).includes("2026-05-01,expense,12.34,Snacks,Chips"));
check("CSV export requires a session", (await fetch(`${base}/transactions/export`)).status === 401);

// --- Logout -----------------------------------------------------------------

await submit("/", has("Log out"), {});
check("logging out clears the session cookie", !/^ledger_session=[^;]+/.test(cookie));
check("after logging out the dashboard redirects", (await get("/")).status === 307);

console.log(failures === 0 ? "\nAll smoke checks passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
