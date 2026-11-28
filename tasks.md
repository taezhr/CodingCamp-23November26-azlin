# Implementation Plan: Expense & Budget Visualizer

## Overview

Build a fully client-side expense tracker using plain HTML, CSS, and Vanilla JavaScript. The implementation follows a Model → View → Controller pattern in a single `app.js` file, with Chart.js loaded from CDN. Tasks proceed from project scaffolding through each logical module to final wiring and integration.

## Tasks

- [x] 1. Set up project file structure and HTML skeleton
  - Create `index.html`, `css/style.css`, and `js/app.js` at the workspace root
  - Add the Chart.js v4 CDN `<script>` tag to `index.html`
  - Link `css/style.css` and `js/app.js` in `index.html`
  - Add the `<canvas id="expenseChart">` element, the balance display element, the transaction list container, and the Input_Form markup (text field for Item_Name, number field for Amount, dropdown for Category with options Food / Transport / Fun, and a submit button)
  - Add placeholder elements for inline validation error messages beneath each field
  - _Requirements: 1.1, 1.2, 3.1, 4.1, 6.1, 6.2, 6.3, 6.4_

- [x] 2. Implement `StorageModule`
  - [x] 2.1 Implement `StorageModule` in `js/app.js`
    - Implement `load()` — reads and JSON-parses `"expense_transactions"` from `localStorage`; wraps parse in `try/catch`, falls back to `[]` and clears the bad key on failure
    - Implement `save(transactions)` — JSON-stringifies the array and calls `localStorage.setItem`; wraps in `try/catch`, surfaces a persistent banner if storage is unavailable
    - Implement `addTransaction(tx)` — appends to the in-memory array and calls `save()`
    - Implement `deleteTransaction(id)` — filters the array by ID and calls `save()`; no-op if ID not found
    - Implement `getAll()` — returns the current in-memory array
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [ ]* 2.2 Write unit tests for `StorageModule`
    - Test `load()` on empty storage returns `[]`
    - Test `load()` with valid JSON returns the parsed array
    - Test `load()` with malformed JSON returns `[]` and clears the key
    - Test `addTransaction(tx)` — item appears in `getAll()` and in storage
    - Test `deleteTransaction(id)` — item no longer appears in `getAll()` or storage
    - Test `deleteTransaction` with unknown ID leaves the array unchanged
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [x] 3. Implement `Validator`
  - [x] 3.1 Implement `Validator.validate()` in `js/app.js`
    - Accept `{ name, amount, category }` and return `{ valid: boolean, errors: { name?, amount?, category? } }`
    - `name`: fail if empty after trimming
    - `amount`: fail if not finite or not greater than zero
    - `category`: fail if not one of `["Food", "Transport", "Fun"]`
    - _Requirements: 1.4, 1.5_

  - [ ]* 3.2 Write unit tests for `Validator`
    - Empty `name` → `valid: false`, error on `name`
    - Whitespace-only `name` → `valid: false`, error on `name`
    - Amount `0` → `valid: false`, error on `amount`
    - Amount `-5` → `valid: false`, error on `amount`
    - Amount `"abc"` → `valid: false`, error on `amount`
    - Valid name, positive amount, valid category → `valid: true`, no errors
    - Invalid category string → `valid: false`, error on `category`
    - _Requirements: 1.4, 1.5_

- [ ] 4. Checkpoint — Ensure `StorageModule` and `Validator` tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 5. Implement `UIModule`
  - [x] 5.1 Implement `UIModule.renderList(transactions)` in `js/app.js`
    - Clear the transaction list container and re-render one row per transaction showing Item_Name, Amount, and Category
    - Each row includes a delete button with the transaction ID stored in a `data-id` attribute
    - Apply `overflow-y: auto` (or scroll) to the list container so it scrolls when rows exceed the visible area
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [x] 5.2 Implement `UIModule.renderBalance(transactions)` in `js/app.js`
    - Sum all `amount` values and update the balance display element
    - Display `0` when the array is empty
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

  - [x] 5.3 Implement `UIModule.showErrors(errors)` and `UIModule.clearErrors()` in `js/app.js`
    - `showErrors` places the error message in the placeholder element beneath each offending field
    - `clearErrors` removes all inline error messages
    - _Requirements: 1.4, 1.5_

  - [ ] 5.4 Implement `UIModule.resetForm()` in `js/app.js`
    - Resets all Input_Form fields to their default empty/unselected state
    - _Requirements: 1.6_

- [x] 6. Implement `ChartModule`
  - [ ] 6.1 Implement `ChartModule.init(canvasId)` in `js/app.js`
    - Check for `window.Chart`; if absent, replace the canvas with a "Chart unavailable — could not load Chart.js" message and return
    - Create a Chart.js pie chart instance on the canvas with empty initial data
    - _Requirements: 4.1, 4.5, 6.4_

  - [x] 6.2 Implement `ChartModule.update(transactions)` in `js/app.js`
    - Aggregate transaction amounts by category using `CATEGORY_COLORS` (`Food: "#FF6384"`, `Transport: "#36A2EB"`, `Fun: "#FFCE56"`)
    - Include only categories that have at least one transaction as chart segments
    - Call `chart.update()` to re-render; display an empty/placeholder state when the array is empty
    - Include the category legend using Chart.js built-in legend
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

- [x] 7. Wire all modules together in the initialization block
  - [ ] 7.1 Add `DOMContentLoaded` event listener in `js/app.js`
    - Call `StorageModule.load()` to populate in-memory state
    - Call `UIModule.renderList()`, `UIModule.renderBalance()`, `ChartModule.init()`, and `ChartModule.update()` to populate the UI on page load
    - _Requirements: 5.3, 5.4_

  - [x] 7.2 Wire the form `submit` event
    - Prevent default form submission
    - Call `UIModule.clearErrors()`, then `Validator.validate()` with form field values
    - On validation failure: call `UIModule.showErrors(errors)` — do not reset the form
    - On validation success: build a transaction object using `crypto.randomUUID()`, call `StorageModule.addTransaction()`, then `UIModule.renderList()`, `UIModule.renderBalance()`, `ChartModule.update()`, and `UIModule.resetForm()`
    - _Requirements: 1.3, 1.4, 1.5, 1.6, 2.3, 3.2, 4.3, 5.1_

  - [x] 7.3 Wire the transaction list click event (event delegation)
    - Attach a single click listener to the list container
    - Identify delete-button clicks by `data-id` attribute
    - Call `StorageModule.deleteTransaction(id)`, then `UIModule.renderList()`, `UIModule.renderBalance()`, and `ChartModule.update()`
    - _Requirements: 2.5, 2.6, 3.3, 4.4, 5.2_

- [x] 8. Implement responsive CSS in `css/style.css`
  - Define CSS custom properties for colors and spacing
  - Layout the page using flexbox/grid so it renders correctly from 360 px to 1920 px
  - Style the Input_Form, Transaction_List rows (including delete button), balance display, and chart container
  - Add the `overflow-y` scroll behavior to the transaction list container
  - _Requirements: 2.2, 7.3_

- [ ] 9. Final checkpoint — Ensure all tests pass and the app works end-to-end
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at logical breaks
- Unit tests cover the two pure/near-pure modules (`Validator` and `StorageModule`); no property-based tests are used because the design explicitly rules them out for this UI-driven CRUD app
- No test runner is part of the deliverable; tests can be run ad-hoc in the browser console or via a lightweight inline harness removed before final delivery

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "3.1"] },
    { "id": 2, "tasks": ["2.2", "3.2"] },
    { "id": 3, "tasks": ["4"] },
    { "id": 4, "tasks": ["5.1", "5.2", "5.3", "5.4", "6.1"] },
    { "id": 5, "tasks": ["6.2"] },
    { "id": 6, "tasks": ["7.1"] },
    { "id": 7, "tasks": ["7.2", "7.3"] },
    { "id": 8, "tasks": ["8"] },
    { "id": 9, "tasks": ["9"] }
  ]
}
```
