# Design Document: Expense & Budget Visualizer

## Overview

The Expense & Budget Visualizer is a fully client-side, single-page web application built with plain HTML, CSS, and Vanilla JavaScript. It records personal expense transactions, displays them in a scrollable list with a running balance, and renders a live pie chart (via Chart.js from CDN) showing spending distribution by category. All data persists across browser sessions through the Web Storage API (`localStorage`). No server, build tool, package manager, or account is involved.

**Key design decisions:**

| Decision | Choice | Rationale |
|---|---|---|
| Persistence layer | `localStorage` (JSON-serialized) | Zero-dependency, works offline, universally available in target browsers |
| Charting library | Chart.js v4 via jsDelivr CDN | Minimal setup, well-documented pie chart support, no install step |
| JavaScript style | Vanilla ES2020 (modules optional) | Matches no-build-tool constraint; maximum browser compatibility |
| CSS approach | Custom properties + flexbox/grid | Responsive without a framework; single file |
| ID generation | `crypto.randomUUID()` | Collision-free, natively available in all target browsers |

---

## Architecture

The app is a **single HTML page** that loads one external CSS file and one external JS file. It follows a simple **Model → View → Controller** pattern implemented in a single `app.js` file — no module bundler required.

```mermaid
flowchart TD
    subgraph Browser
        HTML[index.html]
        CSS[css/style.css]
        JS[js/app.js]
        LS[(localStorage)]
        CDN[Chart.js CDN]
    end

    HTML -->|loads| CSS
    HTML -->|loads| CDN
    HTML -->|loads| JS
    JS -->|reads/writes| LS
    JS -->|renders| HTML
    CDN -->|Chart API| JS
```

### Data flow for adding a transaction

```mermaid
sequenceDiagram
    actor User
    participant Form as Input Form (DOM)
    participant Validator
    participant Store as Storage Module
    participant UI as UI Module
    participant Chart as ChartModule

    User->>Form: Fill fields + submit
    Form->>Validator: validate(formData)
    alt invalid
        Validator-->>Form: show inline errors
    else valid
        Validator-->>Store: addTransaction(tx)
        Store->>Store: append to array
        Store->>Store: localStorage.setItem(...)
        Store-->>UI: refreshList()
        Store-->>UI: refreshBalance()
        Store-->>Chart: refreshChart()
        UI-->>Form: reset()
    end
```

---

## Components and Interfaces

The JavaScript is organized into four **logical modules** (plain objects/closures in `app.js`):

### 1. `StorageModule`

Responsible for all reads and writes to `localStorage`. All other modules call into this one to mutate or query the transaction list.

```
StorageModule.load()           → Transaction[]
StorageModule.save(tx[])       → void
StorageModule.addTransaction(tx) → void
StorageModule.deleteTransaction(id: string) → void
StorageModule.getAll()         → Transaction[]
```

### 2. `Validator`

Pure functions that check form field values before a transaction is committed.

```
Validator.validate({ name, amount, category })
  → { valid: boolean, errors: { name?, amount?, category? } }
```

Validation rules:
- `name`: non-empty after trimming
- `amount`: numeric, greater than zero
- `category`: one of `['Food', 'Transport', 'Fun']`

### 3. `UIModule`

Owns DOM queries and rendering logic. Called after every state change.

```
UIModule.renderList(tx[])      → void   // re-renders the transaction list
UIModule.renderBalance(tx[])   → void   // recalculates and displays sum
UIModule.showErrors(errors)    → void   // places inline error messages
UIModule.clearErrors()         → void
UIModule.resetForm()           → void
```

### 4. `ChartModule`

Wraps the Chart.js instance. Owns a single `<canvas>` reference and replaces chart data on each update.

```
ChartModule.init(canvasId)     → void   // creates the Chart.js instance
ChartModule.update(tx[])       → void   // aggregates by category, calls chart.update()
```

### Event wiring (in `app.js` initialization block)

```
DOMContentLoaded:
  StorageModule is loaded
  UIModule.renderList, renderBalance called
  ChartModule.init + update called

form submit:
  Validator.validate → on success: StorageModule.addTransaction
                     → UIModule.renderList, renderBalance, resetForm
                     → ChartModule.update

list click (delete button):
  StorageModule.deleteTransaction
  UIModule.renderList, renderBalance
  ChartModule.update
```

---

## Data Models

### Transaction object

```js
{
  id:       string,   // crypto.randomUUID() — unique, collision-free
  name:     string,   // trimmed, non-empty; maps to Item_Name
  amount:   number,   // positive float; stored and read as number
  category: string    // one of: "Food" | "Transport" | "Fun"
}
```

### localStorage schema

| Key | Value |
|---|---|
| `"expense_transactions"` | JSON-serialized `Transaction[]` |

Serialization: `JSON.stringify(array)` on write, `JSON.parse(value) ?? []` on read. A missing or malformed key is treated as an empty array; a `try/catch` around the parse prevents a corrupted value from crashing the app.

### Category color map (used by ChartModule)

```js
const CATEGORY_COLORS = {
  Food:      "#FF6384",
  Transport: "#36A2EB",
  Fun:       "#FFCE56",
};
```

These colors appear in both the chart segments and the legend, ensuring visual consistency between the chart and the transaction list badges.

---

## Error Handling

| Scenario | Handling |
|---|---|
| `localStorage` unavailable (private-browsing quota 0) | Wrap `setItem` in a `try/catch`; show a persistent banner warning that data will not persist this session |
| Corrupted JSON in `localStorage` | `try/catch` around `JSON.parse`; fall back to `[]` and clear the bad key |
| Chart.js CDN fails to load | Detect absence of `window.Chart` on `DOMContentLoaded`; show a static message in place of the canvas: "Chart unavailable — could not load Chart.js" |
| Form submission with empty/invalid fields | Inline error messages beneath each offending field; form is not reset, so the user keeps their partial input |
| Amount field receives non-numeric text | `<input type="number">` prevents most browser-level non-numeric input; Validator additionally checks `isFinite` and `> 0` for cases where the value is set programmatically |
| Delete on non-existent ID | `StorageModule.deleteTransaction` filters by ID; if no match, state is unchanged — no error thrown |

---

## Testing Strategy

PBT is not appropriate for this feature. The application is a UI-driven CRUD app: its core behaviors are DOM rendering, form validation, local storage read/write, and chart updates. These are best covered by specific example-based unit tests and manual/integration checks rather than property-based generators.

### Unit tests (example-based)

Focus on the two pure or near-pure modules:

**Validator**
- Empty `name` field → `valid: false`, error on `name`
- Whitespace-only `name` → `valid: false`, error on `name`
- Amount `0` → `valid: false`, error on `amount`
- Amount `-5` → `valid: false`, error on `amount`
- Amount `"abc"` → `valid: false`, error on `amount`
- Valid name, positive amount, valid category → `valid: true`, no errors
- Invalid category string → `valid: false`, error on `category`

**StorageModule** (with a `localStorage` mock/stub)
- `load()` on empty storage → returns `[]`
- `load()` with valid JSON → returns parsed array
- `load()` with invalid JSON → returns `[]` and clears the key
- `addTransaction(tx)` → item appears in `getAll()` and in storage
- `deleteTransaction(id)` → item no longer in `getAll()` or storage
- `deleteTransaction` with unknown id → array unchanged

**ChartModule (aggregation logic)**
- Given transactions `[{category:"Food", amount:10}, {category:"Food", amount:5}, {category:"Transport", amount:15}]` → aggregated data is `{Food: 15, Transport: 15, Fun: 0 (omitted)}`
- Zero transactions → no segments rendered

### Integration / manual checks

- Page load with pre-populated `localStorage` → list, balance, and chart all reflect stored data before first interaction
- Add transaction → list row appears, balance increments, chart segment updates — all without page reload
- Delete transaction → row removed, balance decrements, chart updates — all without page reload
- Chart.js CDN blocked (DevTools offline) → fallback message shown, rest of app still functional
- `localStorage` blocked (simulate in DevTools) → banner appears, app still usable for the session
- Responsive layout: test at 360 px, 768 px, 1280 px, and 1920 px viewport widths
- Cross-browser smoke test: load in Chrome, Firefox, Edge, and Safari; verify form, list, balance, and chart all render correctly

### File layout

```
index.html
css/
  style.css
js/
  app.js
```

No test runner or test files are part of the deliverable. Unit tests listed above can be run ad-hoc in the browser console or via a simple test harness added during development and removed before delivery.
