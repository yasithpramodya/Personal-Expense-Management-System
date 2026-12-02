# Personal Expense Management System — Project Report & Overview

**University:** Rajarata University of Sri Lanka  
**Faculty:** Faculty of Technology  
**Department:** Information & Communication Technology  
**Degree:** Bachelor of Information Communication Technology (BICT)  
**Module:** ICT 2308 – Database Systems (Individual Mini Project)

---

## 1. Introduction
The **Personal Expense Management System (FinTrack)** is a full-stack web application designed to help individuals record, organize, and analyze their daily financial activities. Built on a normalized MySQL relational database with an Express.js REST API and a React.js (Vite + Tailwind CSS) frontend, the system demonstrates core relational database concepts alongside modern software engineering practices.

## 2. Background of the Project
Many individuals rely on informal notes, memory, or unstructured spreadsheets to track their income and expenses. These manual approaches are error-prone, difficult to summarize across months, and lack real-time budget alerts. A dedicated database-driven web application solves these problems by enforcing data integrity and automating financial calculations.

## 3. Problem Statement
Without a structured financial tracking system:
- Users lose visibility into where their money is spent each month.
- Manual calculations of total balance, category totals, and remaining budgets are slow and inconsistent.
- Unstructured data leads to duplicate entries, invalid amounts, and missing categorization.

## 4. Project Objectives
- Design and implement a **3NF normalized MySQL database** (`personal_expense_db`) with primary keys, foreign keys, unique constraints, check constraints, and indexes.
- Build a secure **Node.js + Express.js REST API** with JWT authentication, bcrypt password hashing, and parameterized SQL queries.
- Develop a responsive, modern **React.js + Tailwind CSS** dashboard for managing income, expenses, categories, payment methods, monthly budgets, and financial reports.
- Enforce strict **multi-user data isolation** at both the API and database levels.

## 5. Scope of the Project
- **In Scope:** User registration and login, income/expense CRUD, custom categories and payment methods, monthly category budgets with overspending alerts, real-time dashboard analytics, 6 types of financial reports with CSV export, and account settings.
- **Out of Scope:** Automated bank feed synchronization, multi-currency live exchange rates, and mobile native apps.

## 6. Functional Requirements
1. **Authentication:** Register, login, profile viewing/updating, password change, and logout.
2. **Income & Expense Management:** Add, edit, delete, search, and filter transactions by date, category, and payment method.
3. **Category Management:** Create, edit, search, and safely delete `INCOME` and `EXPENSE` categories.
4. **Payment Method Management:** Manage payment methods (`Cash`, `Bank Transfer`, `Debit Card`, `Credit Card`, `Mobile Payment`, etc.).
5. **Budget Management:** Set monthly budgets for expense categories and track amount spent, remaining balance, and usage percentage.
6. **Dashboard & Reports:** Real-time summary cards, Recharts visualizations, and CSV report exports.

## 7. Non-Functional Requirements
- **Security:** Passwords hashed with `bcryptjs`; routes protected by JWT; SQL injection prevented via parameterized queries; ownership verified on every query.
- **Performance:** Composite indexes on `(user_id, transaction_date)` and `(user_id, category_id)` for fast analytical queries.
- **Usability & Responsiveness:** Clean SaaS interface responsive across desktop, laptop, tablet, and mobile viewports.

## 8. System Architecture
```text
[React.js + Tailwind CSS Frontend (Vite)]
                  │  Axios + JWT Bearer Token (JSON/HTTPS)
                  ▼
[Node.js + Express.js REST API Server]
  ├── Auth Middleware (JWT Verification)
  ├── Validation Middleware (express-validator)
  └── Controllers & Services (Parameterized SQL)
                  │  mysql2 Connection Pool
                  ▼
[MySQL 8.0+ Relational Database (personal_expense_db)]
```

## 9. ER Diagram
See [database-design.md](file:///c:/Users/User/OneDrive/Desktop/income/personal-expense-management/documentation/database-design.md) for the complete Mermaid ER Diagram.

## 10. Database Design
Five core tables: `Users`, `Categories`, `Payment_Methods`, `Transactions`, and `Budgets`. Details in [database-design.md](file:///c:/Users/User/OneDrive/Desktop/income/personal-expense-management/documentation/database-design.md).

## 11. Normalization (1NF, 2NF, 3NF)
- **1NF:** Atomic attributes and single-value cells across all tables.
- **2NF:** Single-column surrogate primary keys eliminate partial dependencies.
- **3NF:** Eliminated transitive dependencies (e.g., `Transactions` does not store `category_type`, and `Budgets` does not store derived `amount_spent`).

## 12. SQL Implementation
Implemented in [personal_expense_db.sql](file:///c:/Users/User/OneDrive/Desktop/income/personal-expense-management/database/personal_expense_db.sql) and verified with [test_queries.sql](file:///c:/Users/User/OneDrive/Desktop/income/personal-expense-management/database/test_queries.sql).

## 13. CRUD Operations
Full Create, Read, Update, and Delete operations are implemented for Transactions (Income & Expenses), Categories, Payment Methods, and Budgets.

## 14. User Interface Screenshots
*(Capture screenshots of Login, Register, Dashboard, Income, Expenses, Categories, Payment Methods, Budgets, and Reports pages after running the application locally.)*

## 15. System Testing
See [testing-report.md](file:///c:/Users/User/OneDrive/Desktop/income/personal-expense-management/documentation/testing-report.md) for full test cases and verification results.

## 16. Results and Discussion
The system successfully calculates real-time balances, enforces referential integrity, blocks cross-user access, and generates accurate monthly and category reports directly from MySQL queries.

## 17. Conclusion
The Personal Expense Management System fulfills all academic and technical objectives of ICT 2308 by combining a properly normalized 3NF MySQL database with a secure REST API and modern React user interface.

## 18. References
1. MySQL 8.0 Reference Manual — https://dev.mysql.com/doc/
2. Express.js Documentation — https://expressjs.com/
3. React Documentation — https://react.dev/
4. Tailwind CSS Documentation — https://tailwindcss.com/
5. Recharts Documentation — https://recharts.org/
