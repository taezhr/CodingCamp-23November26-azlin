# Requirements Document

## Introduction

The Expense & Budget Visualizer is a client-side web application that lets users record personal transactions, review their spending history, and understand category-level spending distribution through a live pie chart. The app runs entirely in the browser using HTML, CSS, and Vanilla JavaScript, with all data persisted in the browser's Local Storage. No backend server, build tools, or account registration is required.

## Glossary

- **App**: The Expense & Budget Visualizer web application.
- **Transaction**: A single expense record consisting of an Item Name, Amount, and Category.
- **Item_Name**: A short text label that describes what money was spent on.
- **Amount**: A positive numeric value representing the cost of a Transaction in the user's local currency.
- **Category**: One of three predefined spending labels — Food, Transport, or Fun.
- **Transaction_List**: The scrollable on-screen list that displays all saved Transactions.
- **Balance**: The running total of all Transaction Amounts currently stored.
- **Chart**: A pie chart rendered by Chart.js that shows the percentage share of total spending per Category.
- **Input_Form**: The HTML form through which the user enters a new Transaction.
- **Local_Storage**: The browser's built-in Web Storage API used to persist Transaction data between sessions.
- **Validator**: The client-side logic that checks Input_Form fields before a Transaction is saved.

---

## Requirements

### Requirement 1: Transaction Input

**User Story:** As a user, I want to enter a new expense through a form, so that I can record what I spent money on.

#### Acceptance Criteria

1. THE Input_Form SHALL contain a text field for Item_Name, a numeric field for Amount, and a dropdown selector for Category.
2. THE Input_Form SHALL offer exactly three Category options: Food, Transport, and Fun.
3. WHEN the user submits the Input_Form with all fields filled, THE App SHALL add a new Transaction to the Transaction_List and persist it to Local_Storage.
4. IF the user submits the Input_Form with any field empty, THEN THE Validator SHALL display an inline error message identifying which fields are missing and SHALL NOT save the Transaction.
5. IF the user enters a non-positive value in the Amount field, THEN THE Validator SHALL display an error message and SHALL NOT save the Transaction.
6. WHEN a Transaction is successfully saved, THE Input_Form SHALL reset all fields to their default empty state.

---

### Requirement 2: Transaction List

**User Story:** As a user, I want to see all my recorded expenses in a list, so that I can review my spending history.

#### Acceptance Criteria

1. THE Transaction_List SHALL display every stored Transaction, each showing its Item_Name, Amount, and Category.
2. THE Transaction_List SHALL be vertically scrollable when the number of Transactions exceeds the visible area.
3. WHEN a new Transaction is added, THE Transaction_List SHALL update immediately to show the new entry without requiring a page reload.
4. THE Transaction_List SHALL render each Transaction with a delete control.
5. WHEN the user activates the delete control on a Transaction, THE App SHALL remove that Transaction from the Transaction_List and from Local_Storage.
6. WHEN the user activates the delete control on a Transaction, THE Transaction_List SHALL update immediately to reflect the removal without requiring a page reload.

---

### Requirement 3: Balance Display

**User Story:** As a user, I want to see my total spending at a glance, so that I know how much I have recorded in total.

#### Acceptance Criteria

1. THE App SHALL display the Balance at the top of the page at all times.
2. WHEN a Transaction is added, THE App SHALL recalculate and display the updated Balance immediately.
3. WHEN a Transaction is deleted, THE App SHALL recalculate and display the updated Balance immediately.
4. WHILE no Transactions are stored, THE App SHALL display a Balance of zero.

---

### Requirement 4: Category Pie Chart

**User Story:** As a user, I want to see a pie chart of my spending by category, so that I can understand where my money is going.

#### Acceptance Criteria

1. THE Chart SHALL render as a pie chart divided into segments representing the Category shares of total spending.
2. THE Chart SHALL display one segment per Category that has at least one Transaction.
3. WHEN a Transaction is added, THE Chart SHALL update automatically to reflect the new Category distribution.
4. WHEN a Transaction is deleted, THE Chart SHALL update automatically to reflect the revised Category distribution.
5. WHILE no Transactions are stored, THE Chart SHALL display an empty or placeholder state.
6. THE Chart SHALL include a legend identifying each Category by color label.

---

### Requirement 5: Data Persistence

**User Story:** As a user, I want my expenses to be saved between browser sessions, so that I do not lose my data when I close the tab.

#### Acceptance Criteria

1. WHEN a Transaction is added, THE App SHALL write the full Transaction_List to Local_Storage.
2. WHEN a Transaction is deleted, THE App SHALL write the updated Transaction_List to Local_Storage.
3. WHEN the App loads, THE App SHALL read all Transactions from Local_Storage and populate the Transaction_List, Balance, and Chart before the user interacts with the page.
4. IF Local_Storage contains no data on load, THEN THE App SHALL initialize with an empty Transaction_List, a Balance of zero, and an empty Chart state.

---

### Requirement 6: File and Code Structure

**User Story:** As a developer, I want the project to follow a clean single-file-per-type structure, so that the codebase stays maintainable and easy to navigate.

#### Acceptance Criteria

1. THE App SHALL be structured so that all CSS styles reside in exactly one file located in a `css/` directory.
2. THE App SHALL be structured so that all JavaScript logic resides in exactly one file located in a `js/` directory.
3. THE App SHALL be deliverable as a standalone HTML file that can be opened directly in a browser without a server.
4. WHERE Chart.js is used, THE App SHALL load it from a CDN reference in the HTML file and SHALL NOT require a local installation or build step.

---

### Requirement 7: Browser Compatibility

**User Story:** As a user, I want the app to work in any modern browser, so that I can use it regardless of my preferred browser.

#### Acceptance Criteria

1. THE App SHALL function correctly in the current stable releases of Chrome, Firefox, Edge, and Safari.
2. THE App SHALL use only Web APIs that are available without flags in those four browsers.
3. THE App SHALL render and operate correctly on screen widths from 360 px to 1920 px.
