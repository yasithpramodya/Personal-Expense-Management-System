# Database Design & ER Diagram

**Project:** Personal Expense Management System  
**Module:** ICT 2308 – Database Systems  
**Database Name:** `personal_expense_db`  
**RDBMS:** MySQL 8.0+ (InnoDB Storage Engine, `utf8mb4_unicode_ci`)

---

## 1. Entity Relationship (ER) Diagram

```mermaid
erDiagram
    Users {
        INT user_id PK "AUTO_INCREMENT"
        VARCHAR(100) full_name "NOT NULL"
        VARCHAR(150) email UK "NOT NULL, UNIQUE"
        VARCHAR(255) password_hash "NOT NULL"
        TIMESTAMP created_at "DEFAULT CURRENT_TIMESTAMP"
    }

    Categories {
        INT category_id PK "AUTO_INCREMENT"
        INT user_id FK "NOT NULL -> Users.user_id"
        VARCHAR(100) category_name "NOT NULL"
        ENUM category_type "NOT NULL ('INCOME','EXPENSE')"
    }

    Payment_Methods {
        INT payment_method_id PK "AUTO_INCREMENT"
        INT user_id FK "NOT NULL -> Users.user_id"
        VARCHAR(50) method_name "NOT NULL"
    }

    Transactions {
        INT transaction_id PK "AUTO_INCREMENT"
        INT user_id FK "NOT NULL -> Users.user_id"
        INT category_id FK "NOT NULL -> Categories.category_id"
        INT payment_method_id FK "NOT NULL -> Payment_Methods.payment_method_id"
        DECIMAL(10_2) amount "NOT NULL, CHECK (amount > 0)"
        DATE transaction_date "NOT NULL"
        VARCHAR(255) description "NULLABLE"
        TIMESTAMP created_at "DEFAULT CURRENT_TIMESTAMP"
    }

    Budgets {
        INT budget_id PK "AUTO_INCREMENT"
        INT user_id FK "NOT NULL -> Users.user_id"
        INT category_id FK "NOT NULL -> Categories.category_id"
        DATE budget_month "NOT NULL, CHECK (DAY = 1)"
        DECIMAL(10_2) budget_amount "NOT NULL, CHECK (budget_amount > 0)"
    }

    Users ||--o{ Categories : "owns (1:M)"
    Users ||--o{ Payment_Methods : "owns (1:M)"
    Users ||--o{ Transactions : "records (1:M)"
    Users ||--o{ Budgets : "sets (1:M)"
    Categories ||--o{ Transactions : "classifies (1:M)"
    Payment_Methods ||--o{ Transactions : "used in (1:M)"
    Categories ||--o{ Budgets : "allocated to (1:M)"
```

---

## 2. Relational Schema & Constraints Summary

| Table | Primary Key | Foreign Keys | Unique & Check Constraints |
| :--- | :--- | :--- | :--- |
| **Users** | `user_id` | — | `UNIQUE(email)`, `CHECK(CHAR_LENGTH(TRIM(full_name)) > 0)` |
| **Categories** | `category_id` | `user_id` → `Users(user_id)` (`ON DELETE CASCADE`) | `UNIQUE(user_id, category_name, category_type)`, `UNIQUE(user_id, category_id)` |
| **Payment_Methods** | `payment_method_id` | `user_id` → `Users(user_id)` (`ON DELETE CASCADE`) | `UNIQUE(user_id, method_name)`, `UNIQUE(user_id, payment_method_id)` |
| **Transactions** | `transaction_id` | `user_id` → `Users(user_id)` (`ON DELETE CASCADE`)<br>`(user_id, category_id)` → `Categories(user_id, category_id)` (`ON DELETE RESTRICT`)<br>`(user_id, payment_method_id)` → `Payment_Methods(user_id, payment_method_id)` (`ON DELETE RESTRICT`) | `CHECK(amount > 0)` |
| **Budgets** | `budget_id` | `user_id` → `Users(user_id)` (`ON DELETE CASCADE`)<br>`(user_id, category_id)` → `Categories(user_id, category_id)` (`ON DELETE RESTRICT`) | `UNIQUE(user_id, category_id, budget_month)`, `CHECK(budget_amount > 0)`, `CHECK(DAY(budget_month) = 1)` |

### Ownership Consistency & Integrity Enforcement

1. **Cross-User Isolation at the Database Level:**  
   By defining composite unique keys `(user_id, category_id)` on `Categories` and `(user_id, payment_method_id)` on `Payment_Methods`, and referencing those composite keys from `Transactions` and `Budgets`, MySQL itself prevents User A from inserting a transaction or budget referencing a category or payment method owned by User B.
2. **Safe Category & Payment Method Deletion:**  
   `ON DELETE RESTRICT` on `Transactions` and `Budgets` ensures a category or payment method cannot be deleted while referenced by existing financial records.
3. **Expense-Only Budgets:**  
   Triggers `trg_budgets_expense_only_insert` and `trg_budgets_expense_only_update` reject any attempt to attach a budget to an `INCOME` category.

---

## 3. Normalization Analysis (1NF, 2NF, 3NF)

### First Normal Form (1NF)
- Every table has an atomic Primary Key (`user_id`, `category_id`, `payment_method_id`, `transaction_id`, `budget_id`).
- All columns store single, atomic values (no repeating groups or comma-separated lists).
- Each row is uniquely identifiable.

### Second Normal Form (2NF)
- All five tables are in 1NF and use single-attribute surrogate primary keys (`AUTO_INCREMENT` integers).
- Because the primary key of each table is a single column, there can be no partial dependencies of non-key attributes on a subset of the primary key.

### Third Normal Form (3NF)
- Every non-key attribute depends **only** on the primary key of its table (no transitive dependencies):
  - **Transactions** does **not** store `transaction_type` (`INCOME`/`EXPENSE`), `category_name`, or `method_name`. Storing `transaction_type` in `Transactions` would create a transitive dependency (`transaction_id → category_id → category_type`). Instead, the transaction type is derived cleanly by joining `Categories`.
  - **Budgets** does **not** store `amount_spent` or `remaining_amount` as columns, because those are derived aggregates calculated dynamically from `Transactions`.
  - **Users**, **Categories**, and **Payment_Methods** each represent a single entity with no transitive attributes.

---

## 4. Indexes for Query Performance

- `idx_categories_user_type (user_id, category_type)` — accelerates fetching income vs. expense categories per user.
- `idx_payment_methods_user (user_id)` — accelerates listing a user's payment methods.
- `idx_transactions_user_date (user_id, transaction_date)` — accelerates dashboard summaries, date-range filters, and monthly reports.
- `idx_transactions_user_category (user_id, category_id)` — accelerates category-wise expense breakdowns and budget spending calculations.
- `idx_transactions_user_pm (user_id, payment_method_id)` — accelerates payment method filtering and reports.
- `idx_budgets_user_month (user_id, budget_month)` — accelerates monthly budget lookups.
