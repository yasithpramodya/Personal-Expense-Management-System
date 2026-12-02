# Personal Expense Management System (FinTrack)

**ICT 2308 – Database Systems | Individual Mini Project**  
**Rajarata University of Sri Lanka** — Faculty of Technology, Department of Information & Communication Technology (BICT)

## Overview

**FinTrack** is a full-stack Personal Expense Management System built with **React.js (Vite)**, **Tailwind CSS**, **Node.js / Express.js**, and **MySQL**. It allows users to record daily income and expenses, manage categories and payment methods, set monthly budgets with overspending warnings, view real-time dashboard analytics, and export financial reports to CSV.

## Technology Stack

- **Frontend:** React.js (Vite), Tailwind CSS, React Router DOM, Axios, Recharts, Lucide React
- **Backend:** Node.js, Express.js, REST API, bcryptjs, jsonwebtoken (JWT), express-validator, helmet, cors
- **Database:** MySQL 8.0+ (3NF normalized relational schema)

## Project Structure

```text
personal-expense-management/
├── frontend/                  # React + Vite + Tailwind CSS client
├── backend/                   # Node.js + Express REST API server
├── database/
│   ├── personal_expense_db.sql   # Complete MySQL schema, triggers & sample data
│   └── test_queries.sql          # Analytical & constraint verification queries
├── documentation/
│   ├── project-overview.md       # Complete 18-section university project report
│   ├── database-design.md        # Mermaid ER Diagram, 1NF/2NF/3NF & schema docs
│   ├── api-documentation.md      # REST API endpoints reference
│   └── testing-report.md         # System test cases matrix
├── .env.example
├── .gitignore
└── README.md
```

## Setup & Installation

### 1. Database Setup (MySQL)
1. Open **MySQL Workbench** or the MySQL CLI.
2. Execute `database/personal_expense_db.sql` to create `personal_expense_db`, all 5 tables, triggers, indexes, and sample data.
3. Optionally run `database/test_queries.sql` to verify JOINs, aggregates, and constraints.

### 2. Backend Setup
```bash
cd personal-expense-management/backend
cp .env.example .env
# Edit .env with your MySQL credentials and a strong JWT_SECRET
npm install
npm run dev
```
The API server will start on `http://localhost:5000`.

To run backend unit tests:
```bash
cd personal-expense-management/backend
npm test
```

### 3. Frontend Setup
```bash
cd personal-expense-management/frontend
npm install
npm run dev
```
The React application will start on `http://localhost:5173`.
