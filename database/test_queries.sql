-- ============================================================================
-- Personal Expense Management System - Verification & Analytical SQL Queries
-- Module: ICT 2308 – Database Systems
-- Run this script after executing personal_expense_db.sql
-- ============================================================================

USE personal_expense_db;

-- 1. Verify row counts across all 5 tables
SELECT 'Users' AS table_name, COUNT(*) AS row_count FROM Users
UNION ALL
SELECT 'Categories', COUNT(*) FROM Categories
UNION ALL
SELECT 'Payment_Methods', COUNT(*) FROM Payment_Methods
UNION ALL
SELECT 'Transactions', COUNT(*) FROM Transactions
UNION ALL
SELECT 'Budgets', COUNT(*) FROM Budgets;

-- 2. Dashboard Summary for User 1 (Total Income, Total Expenses, Total Balance)
SELECT
  COALESCE(SUM(CASE WHEN c.category_type = 'INCOME' THEN t.amount ELSE 0 END), 0) AS total_income,
  COALESCE(SUM(CASE WHEN c.category_type = 'EXPENSE' THEN t.amount ELSE 0 END), 0) AS total_expenses,
  COALESCE(SUM(CASE WHEN c.category_type = 'INCOME' THEN t.amount ELSE -t.amount END), 0) AS total_balance
FROM Transactions t
INNER JOIN Categories c ON t.category_id = c.category_id
WHERE t.user_id = 1;

-- 3. Monthly Income vs Expense Summary for User 1 (Grouped by YYYY-MM)
SELECT
  DATE_FORMAT(t.transaction_date, '%Y-%m') AS month,
  COALESCE(SUM(CASE WHEN c.category_type = 'INCOME' THEN t.amount ELSE 0 END), 0) AS monthly_income,
  COALESCE(SUM(CASE WHEN c.category_type = 'EXPENSE' THEN t.amount ELSE 0 END), 0) AS monthly_expense,
  COALESCE(SUM(CASE WHEN c.category_type = 'INCOME' THEN t.amount ELSE -t.amount END), 0) AS net_savings
FROM Transactions t
INNER JOIN Categories c ON t.category_id = c.category_id
WHERE t.user_id = 1
GROUP BY DATE_FORMAT(t.transaction_date, '%Y-%m')
ORDER BY month ASC;

-- 4. Category-Wise Expense Breakdown for User 1 (December 2026)
SELECT
  c.category_name,
  COUNT(t.transaction_id) AS transaction_count,
  SUM(t.amount) AS total_spent
FROM Transactions t
INNER JOIN Categories c ON t.category_id = c.category_id
WHERE t.user_id = 1
  AND c.category_type = 'EXPENSE'
  AND t.transaction_date >= '2026-12-01'
  AND t.transaction_date < '2027-01-01'
GROUP BY c.category_id, c.category_name
ORDER BY total_spent DESC;

-- 5. Detailed Transaction History with Multi-Table JOIN (User 1)
SELECT
  t.transaction_id,
  t.transaction_date,
  c.category_type,
  c.category_name,
  pm.method_name AS payment_method,
  t.amount,
  t.description
FROM Transactions t
INNER JOIN Categories c ON t.category_id = c.category_id
INNER JOIN Payment_Methods pm ON t.payment_method_id = pm.payment_method_id
WHERE t.user_id = 1
ORDER BY t.transaction_date DESC, t.transaction_id DESC
LIMIT 10;

-- 6. Budget vs Actual Spending Report (User 1, December 2026)
SELECT
  b.budget_id,
  c.category_name,
  DATE_FORMAT(b.budget_month, '%Y-%m') AS budget_month,
  b.budget_amount,
  COALESCE(SUM(t.amount), 0) AS amount_spent,
  (b.budget_amount - COALESCE(SUM(t.amount), 0)) AS remaining_amount,
  ROUND((COALESCE(SUM(t.amount), 0) / b.budget_amount) * 100, 2) AS usage_percentage
FROM Budgets b
INNER JOIN Categories c ON b.category_id = c.category_id
LEFT JOIN Transactions t
  ON t.user_id = b.user_id
  AND t.category_id = b.category_id
  AND DATE_FORMAT(t.transaction_date, '%Y-%m-01') = b.budget_month
WHERE b.user_id = 1
  AND b.budget_month = '2026-12-01'
GROUP BY b.budget_id, c.category_name, b.budget_month, b.budget_amount
ORDER BY usage_percentage DESC;

-- 7. Payment Method Usage Report (User 1)
SELECT
  pm.method_name,
  COUNT(t.transaction_id) AS total_transactions,
  COALESCE(SUM(CASE WHEN c.category_type = 'INCOME' THEN t.amount ELSE 0 END), 0) AS total_inflow,
  COALESCE(SUM(CASE WHEN c.category_type = 'EXPENSE' THEN t.amount ELSE 0 END), 0) AS total_outflow
FROM Payment_Methods pm
LEFT JOIN Transactions t ON pm.payment_method_id = t.payment_method_id
LEFT JOIN Categories c ON t.category_id = c.category_id
WHERE pm.user_id = 1
GROUP BY pm.payment_method_id, pm.method_name
ORDER BY total_transactions DESC;

-- ============================================================================
-- NEGATIVE / CONSTRAINT VERIFICATION TESTS (Uncomment one at a time to test)
-- ============================================================================

-- Test A: Negative or zero amount must fail (chk_transactions_amount_positive)
-- INSERT INTO Transactions (user_id, category_id, payment_method_id, amount, transaction_date, description)
-- VALUES (1, 6, 1, -500.00, '2026-12-02', 'Should fail');

-- Test B: Cross-user category ownership mismatch must fail (fk_transactions_user_category)
-- INSERT INTO Transactions (user_id, category_id, payment_method_id, amount, transaction_date, description)
-- VALUES (1, 16, 1, 500.00, '2026-12-02', 'User 1 using User 2 category - Should fail');

-- Test C: Duplicate monthly budget for same user & category must fail (uq_budgets_user_cat_month)
-- INSERT INTO Budgets (user_id, category_id, budget_month, budget_amount)
-- VALUES (1, 6, '2026-12-01', 25000.00);

-- Test D: Budget on an INCOME category must fail (trg_budgets_expense_only_insert)
-- INSERT INTO Budgets (user_id, category_id, budget_month, budget_amount)
-- VALUES (1, 1, '2026-12-01', 50000.00);
