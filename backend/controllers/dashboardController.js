const { pool } = require('../config/db');
const { normalizeBudgetMonth } = require('../utils/validators');

function getCurrentMonthFirstDay() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}-01`;
}

/**
 * GET /api/dashboard/summary
 * Calculates all totals, current month summary, recent transactions, and budget progress from MySQL.
 */
async function getDashboardSummary(req, res, next) {
  try {
    const userId = req.user.user_id;
    const currentMonthDate = getCurrentMonthFirstDay();
    const currentMonthPrefix = currentMonthDate.slice(0, 7);

    // 1. All-time totals
    const [totalsRows] = await pool.execute(
      `SELECT
        CAST(COALESCE(SUM(CASE WHEN c.category_type = 'INCOME' THEN t.amount ELSE 0 END), 0) AS DOUBLE) AS total_income,
        CAST(COALESCE(SUM(CASE WHEN c.category_type = 'EXPENSE' THEN t.amount ELSE 0 END), 0) AS DOUBLE) AS total_expenses,
        CAST(COALESCE(SUM(CASE WHEN c.category_type = 'INCOME' THEN t.amount ELSE -t.amount END), 0) AS DOUBLE) AS total_balance
      FROM Transactions t
      INNER JOIN Categories c ON t.category_id = c.category_id
      WHERE t.user_id = ?`,
      [userId]
    );

    // 2. Current month income & expenses
    const [monthRows] = await pool.execute(
      `SELECT
        CAST(COALESCE(SUM(CASE WHEN c.category_type = 'INCOME' THEN t.amount ELSE 0 END), 0) AS DOUBLE) AS current_month_income,
        CAST(COALESCE(SUM(CASE WHEN c.category_type = 'EXPENSE' THEN t.amount ELSE 0 END), 0) AS DOUBLE) AS current_month_expenses
      FROM Transactions t
      INNER JOIN Categories c ON t.category_id = c.category_id
      WHERE t.user_id = ?
        AND DATE_FORMAT(t.transaction_date, '%Y-%m-01') = ?`,
      [userId, currentMonthDate]
    );

    // 3. Current month total budget
    const [budgetTotalRows] = await pool.execute(
      `SELECT CAST(COALESCE(SUM(budget_amount), 0) AS DOUBLE) AS monthly_budget
       FROM Budgets
       WHERE user_id = ? AND budget_month = ?`,
      [userId, currentMonthDate]
    );

    // 4. Recent 6 transactions
    const [recentTransactions] = await pool.execute(
      `SELECT
        t.transaction_id,
        t.category_id,
        c.category_name,
        c.category_type,
        t.payment_method_id,
        pm.method_name,
        CAST(t.amount AS DOUBLE) AS amount,
        t.transaction_date,
        t.description
      FROM Transactions t
      INNER JOIN Categories c ON t.category_id = c.category_id
      INNER JOIN Payment_Methods pm ON t.payment_method_id = pm.payment_method_id
      WHERE t.user_id = ?
      ORDER BY t.transaction_date DESC, t.transaction_id DESC
      LIMIT 6`,
      [userId]
    );

    // 5. Current month budget progress indicators
    const [budgetProgress] = await pool.execute(
      `SELECT
        b.budget_id,
        b.category_id,
        c.category_name,
        CAST(b.budget_amount AS DOUBLE) AS budget_amount,
        CAST(COALESCE(SUM(t.amount), 0) AS DOUBLE) AS amount_spent,
        CAST((b.budget_amount - COALESCE(SUM(t.amount), 0)) AS DOUBLE) AS remaining_amount,
        ROUND((COALESCE(SUM(t.amount), 0) / b.budget_amount) * 100, 1) AS usage_percentage
      FROM Budgets b
      INNER JOIN Categories c ON b.category_id = c.category_id
      LEFT JOIN Transactions t
        ON t.user_id = b.user_id
        AND t.category_id = b.category_id
        AND DATE_FORMAT(t.transaction_date, '%Y-%m-01') = b.budget_month
      WHERE b.user_id = ? AND b.budget_month = ?
      GROUP BY b.budget_id, b.category_id, c.category_name, b.budget_amount
      ORDER BY usage_percentage DESC`,
      [userId, currentMonthDate]
    );

    return res.status(200).json({
      success: true,
      data: {
        current_month: currentMonthPrefix,
        total_balance: totalsRows[0].total_balance,
        total_income: totalsRows[0].total_income,
        total_expenses: totalsRows[0].total_expenses,
        monthly_budget: budgetTotalRows[0].monthly_budget,
        current_month_income: monthRows[0].current_month_income,
        current_month_expenses: monthRows[0].current_month_expenses,
        recent_transactions: recentTransactions,
        budget_progress: budgetProgress.map((b) => ({
          ...b,
          usage_percentage: Number(b.usage_percentage) || 0,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/dashboard/monthly-summary
 * Returns monthly income vs expenses grouped by YYYY-MM.
 */
async function getMonthlySummary(req, res, next) {
  try {
    const userId = req.user.user_id;
    const [rows] = await pool.execute(
      `SELECT
        DATE_FORMAT(t.transaction_date, '%Y-%m') AS month,
        CAST(COALESCE(SUM(CASE WHEN c.category_type = 'INCOME' THEN t.amount ELSE 0 END), 0) AS DOUBLE) AS income,
        CAST(COALESCE(SUM(CASE WHEN c.category_type = 'EXPENSE' THEN t.amount ELSE 0 END), 0) AS DOUBLE) AS expenses
      FROM Transactions t
      INNER JOIN Categories c ON t.category_id = c.category_id
      WHERE t.user_id = ?
      GROUP BY DATE_FORMAT(t.transaction_date, '%Y-%m')
      ORDER BY month ASC
      LIMIT 12`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      data: rows,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/dashboard/category-expenses
 * Returns category-wise expense breakdown for a given month (defaults to current month).
 */
async function getCategoryExpenses(req, res, next) {
  try {
    const userId = req.user.user_id;
    const monthParam = req.query.month
      ? normalizeBudgetMonth(req.query.month)
      : getCurrentMonthFirstDay();

    if (!monthParam) {
      return res.status(400).json({
        success: false,
        message: 'Invalid month parameter. Expected YYYY-MM.',
      });
    }

    const [rows] = await pool.execute(
      `SELECT
        c.category_id,
        c.category_name,
        COUNT(t.transaction_id) AS transaction_count,
        CAST(SUM(t.amount) AS DOUBLE) AS total_amount
      FROM Transactions t
      INNER JOIN Categories c ON t.category_id = c.category_id
      WHERE t.user_id = ?
        AND c.category_type = 'EXPENSE'
        AND DATE_FORMAT(t.transaction_date, '%Y-%m-01') = ?
      GROUP BY c.category_id, c.category_name
      ORDER BY total_amount DESC`,
      [userId, monthParam]
    );

    return res.status(200).json({
      success: true,
      data: rows,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboardSummary,
  getMonthlySummary,
  getCategoryExpenses,
};
