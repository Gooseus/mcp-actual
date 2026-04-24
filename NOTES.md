# Fork Notes — mcp-actual

Upstream: [s-stefanov/actual-mcp](https://github.com/s-stefanov/actual-mcp)
This fork: [Gooseus/mcp-actual](https://github.com/Gooseus/mcp-actual)

Working roadmap for features I want in this MCP server. Upstream PRs when each feature is stable + tested.

---

## Prioritized gaps

### P0 — Account CRUD

Currently: no way to create, rename, close, reopen, or delete accounts via MCP. Every account-management operation requires the Actual UI, which breaks agentic workflows.

**The `@actual-app/api` package already exposes all of these.** This is mostly wiring.

| Tool | Signature | Maps to |
|---|---|---|
| `create-account` | `name`, `type` ("checking" / "savings" / "credit" / "other"), `offbudget` (bool) | `api.createAccount()` |
| `update-account` | `id`, `name?`, `offbudget?` | `api.updateAccount()` |
| `close-account` | `id`, `transfer_account_id?` (for remaining balance) | `api.closeAccount()` |
| `reopen-account` | `id` | `api.reopenAccount()` |
| `delete-account` | `id` | `api.deleteAccount()` — destructive, keep gated behind `--enable-write` and add confirmation language in description |

**Related upstream issues:** none open. Clean contribution target.

**Acceptance criteria:**
- Vitest coverage matching upstream's ~86% bar
- Update README with the new tools
- Match existing tool-directory layout (`src/tools/<tool-name>/index.ts` with `schema` + `handler`)

---

### P0 — Starting-balance helper (tiny, pairs with above)

Currently: to set a liability-account starting balance you create a transaction payee'd "Starting Balance" with a negative amount. Works, but it's a convention, not an enforced semantic.

| Tool | Signature | Behavior |
|---|---|---|
| `set-account-starting-balance` | `account_id`, `amount` (decimal), `date?` | Creates (or replaces) a "Starting Balance" transaction dated on/before any existing transaction |

Good first-PR candidate after account CRUD.

---

### P1 — Budget envelope / allocation tools

Currently: categories are readable via `get-grouped-categories`, but you can't *set* monthly budget amounts. This is a huge gap for a *budgeting* MCP — you can observe but not plan.

| Tool | Signature | Maps to |
|---|---|---|
| `get-budget-month` | `month` (YYYY-MM) | `api.getBudgetMonth()` — full month's category allocations |
| `set-budget-amount` | `category_id`, `month` (YYYY-MM), `amount` (int cents) | `api.setBudgetAmount()` |
| `set-budget-carryover` | `category_id`, `month`, `flag` (bool) | `api.setBudgetCarryover()` |
| `hold-budget-for-next-month` | `month`, `amount` | `api.holdBudgetForNextMonth()` |

**Related upstream issues:** none open.

---

### P2 — ActualQL passthrough

Currently: complex filtering requires writing new tools. Exposing ActualQL via a structured schema would let Claude write ad-hoc queries.

| Tool | Signature |
|---|---|
| `run-query` | `table` ("transactions" only in v1), `filter` (JSON), `select` (string[]), `order_by?`, `limit?` |

Build the query server-side from the JSON — don't accept raw query strings (too easy to misuse).

---

### P2 — Amount format consistency

Currently: `create-transaction` takes integer cents (`12030` = $120.30). `import-transactions` takes decimals (`120.30`). Easy to mess up.

**Upstream implication:** fixing this is a breaking API change. Probably needs a versioned migration (accept both, deprecate one). Not a quick PR; would need upstream discussion first.

---

### P3 — Scheduled / recurring transactions

Currently: no tools. Actual supports scheduled transactions natively.

Lower priority because it's not blocking our debt-payoff workflow, but worth noting for later.

---

## Existing upstream issues worth tracking

| # | Title | Relevance |
|---|---|---|
| #112 | Support multiple budget files | Not blocking us (we have one budget), but architecturally interesting. |
| #135, #143 | Concurrent SSE connection crashes | Only matters if we ever switch from stdio to SSE transport. We use stdio. |
| #110 | Return useful error messages | DX quality-of-life. |
| #150 | `update-transaction` crashes when using `payee_name` | Might bite us when we categorize transactions in bulk. |
| #160 | `make-transfer` tool (open PR by robertlestak) | Community example of a feature PR landing pattern. |

---

## Local dev setup

```bash
# In this repo:
npm install
npm run build          # outputs to ./build
npm test               # Vitest, aim for >= 86% coverage on new code

# In actual-budget-ai/:
# setup-mcp.sh respects ACTUAL_MCP_LOCAL_PATH — point it at this fork's build
ACTUAL_MCP_LOCAL_PATH=/Users/shawnmarincas/Projects/mcp-actual/build/index.js ./setup-mcp.sh
```

---

## PR discipline

Before opening each upstream PR:

1. Open an issue first to align on design (maintainer convention).
2. Match test coverage to existing code (~86%).
3. Update README with new tool(s).
4. Ensure ESLint + Prettier pass.
5. One feature per PR — don't bundle.
