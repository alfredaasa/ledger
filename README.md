# Ledger

[![CI](https://github.com/alfredaasa/ledger/actions/workflows/ci.yml/badge.svg)](https://github.com/alfredaasa/ledger/actions/workflows/ci.yml)

A personal finance tracker built with the Next.js App Router. Log income and expenses, set monthly budgets, and see where your money goes.

## Features

- **Dashboard:** monthly income, expenses, net, and savings rate, plus a 6-month income vs. expenses chart, a spending-by-category donut, and recent transactions.
- **Transactions:** add, edit, and delete transactions. Browse month by month, filter by type or category, search descriptions, and page through results. All filters live in the URL, so any view can be bookmarked or shared.
- **Budgets:** set a recurring monthly limit for each expense category. Progress bars turn amber near the limit and red once over it. A pace projection warns you when you're on track to overspend before the month ends.
- **Categories:** starter categories are created at sign-up. You can rename and recolor them, add your own, or delete them. Deleting a category keeps its transactions and marks them uncategorized.
- **CSV import and export:** import bank exports with flexible columns. Missing categories are created automatically, and invalid rows are reported by line number. Exports are neutralized against spreadsheet formula injection.
- **Works without JavaScript:** every form is a server action, so the whole app works with JavaScript disabled. CI tests exactly that path.
- **Accounts:** email and password with scrypt hashing and a signed, `httpOnly` session cookie.
- **Theme:** follows the system light or dark mode.

## Tech stack

| Area      | Tools |
| --------- | ----- |
| Framework | Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript |
| Data      | SQLite through the built-in [`node:sqlite`](https://nodejs.org/api/sqlite.html) module, with versioned SQL migrations |
| Charts    | Recharts |
| Validation | Zod |
| Auth      | jose (JWT session cookie), Node `crypto.scrypt` |
| Testing   | Vitest (unit and integration against in-memory SQLite), HTTP smoke test against a production build |
| CI        | GitHub Actions: Node 22, 24 and 26, plus an end-to-end job |

## Getting started

You need **Node.js 22.22 or newer**.

```bash
git clone https://github.com/alfredaasa/ledger.git
cd ledger
npm install
cp .env.example .env.local    # then set SESSION_SECRET to a long random string
npm run dev
```

Open <http://localhost:3000> and create an account. The database is created automatically at `data/ledger.db`.

To try it with data, import a CSV from **Transactions → Import**:

```csv
date,type,amount,category,description
2026-03-01,income,4200.00,Salary,March pay
2026-03-02,expense,1450.00,Housing,Rent
2026-03-04,expense,86.20,Groceries,Weekly shop
```

### Scripts

| Command             | What it does |
| ------------------- | ------------ |
| `npm run dev`       | Start the development server |
| `npm test`          | Run unit and integration tests |
| `npm run typecheck` | Type-check the project |
| `npm run build`     | Create a production build |
| `npm run test:e2e`  | Run the smoke test against a running server (`BASE_URL`, default `:3000`) |

## Project structure

```
src/
├── app/
│   ├── (auth)/              Login and register pages, auth server actions
│   └── (app)/               Signed-in area (its layout enforces the session)
│       ├── page.tsx         Dashboard
│       ├── transactions/    List, new, edit, import, and the CSV export route
│       ├── budgets/
│       └── categories/
├── components/              Shared UI: charts, month switcher, budget bar
└── lib/                     Framework-free domain logic, all unit tested
    ├── db/                  Connection, migrations, query helpers
    ├── auth/                Password hashing, session tokens, cookies
    ├── transactions.ts      CRUD, filtering, pagination
    ├── reports.ts           Dashboard aggregations
    ├── budgets.ts           Budget status and pace projection
    ├── csv.ts               RFC 4180 parser and serializer
    └── import-export.ts
e2e/smoke.mjs                No-JS end-to-end test of the main user flows
```

## Design notes

- **Money as integer cents.** Amounts are parsed from strings straight into integer cents (`lib/money.ts`) and never pass through floating point. A database `CHECK` constraint rejects non-positive values.
- **Domain logic stays outside the framework.** Everything in `src/lib` takes a database handle as an argument, so tests run against a fresh in-memory SQLite database with no mocks. Pages and server actions are thin wrappers around it.
- **Plain objects from SQLite.** `node:sqlite` returns rows with a `null` prototype, and React refuses to pass those to Client Components. The `all` and `get` helpers in `lib/db` copy rows into plain objects, and a regression test covers it.
- **Progressive enhancement is tested.** The smoke test submits the real forms with plain HTTP, the way a browser with JavaScript disabled would: the hidden action fields plus cookies. It found a real bug in an early version: a bound server action with `useActionState` reset the connection when JavaScript was disabled, so forms now pass ids as hidden fields.
- **Budgets recur.** A budget is a standing monthly limit per category rather than one row per month, which matches how people budget and keeps the schema simple.

## License

[MIT](LICENSE)
