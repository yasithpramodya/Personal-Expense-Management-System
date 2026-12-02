const { pool } = require('../config/db');
const { isValidDateString, parsePositiveInt } = require('../utils/validators');

/**
 * GET /api/reports/monthly
 * Query params: year (optional, e.g., 2026)
 */
async function getMonthlyReport(req, res, next) {
  try {
    const userId = req.user.user_id;
    const { year } = req.query;

    let sql = `
      SELECT
        DATE_FORMAT(t.transaction_date, '%Y-%m') AS month,
        CAST(COALESCE(SUM(CASE WHEN c.category_type = 'INCOME' THEN t.amount ELSE 0 END), 0) AS DOUBLE) AS total_income,
        CAST(COALESCE(SUM(CASE WHEN c.category_type = 'EXPENSE' THEN t.amount ELSE 0 END), 0) AS DOUBLE) AS total_expense,
        CAST(COALESCE(SUM(CASE WHEN c.category_type = 'INCOME' THEN t.amount ELSE -t.amount END), 0) AS DOUBLE) AS net_balance,
        COUNT(t.transaction_id) AS transaction_count
      FROM Transactions t
      INNER JOIN Categories c ON t.category_id = c.category_id
      WHERE t.user_id = ?
    `;
    const params = [userId];

    if (year && /^\d{4}$/.test(year)) {
      sql += ' AND YEAR(t.transaction_date) = ?';
      params.push(Number(year));
    }

    sql += ' GROUP BY DATE_FORMAT(t.transaction_date, \'%Y-%m\') ORDER BY month ASC';

    const [rows] = await pool.execute(sql, params);
    return res.status(200).json({
      success: true,
      data: rows,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/reports/category
 * Query params: month (1-12), year (YYYY), type ('INCOME' | 'EXPENSE')
 */
async function getCategoryReport(req, res, next) {
  try {
    const userId = req.user.user_id;
    const { month, year, type } = req.query;
    const catType = type && ['INCOME', 'EXPENSE'].includes(type.toUpperCase())
      ? type.toUpperCase()
      : 'EXPENSE';

    let sql = `
      SELECT
        c.category_id,
        c.category_name,
        c.category_type,
        COUNT(t.transaction_id) AS transaction_count,
        CAST(COALESCE(SUM(t.amount), 0) AS DOUBLE) AS total_amount
      FROM Categories c
      INNER JOIN Transactions t ON c.category_id = t.category_id AND t.user_id = c.user_id
      WHERE c.user_id = ? AND c.category_type = ?
    `;
    const params = [userId, catType];

    if (year && /^\d{4}$/.test(year)) {
      sql += ' AND YEAR(t.transaction_date) = ?';
      params.push(Number(year));
    }

    if (month && /^(0?[1-9]|1[0-2])$/.test(month)) {
      sql += ' AND MONTH(t.transaction_date) = ?';
      params.push(Number(month));
    }

    sql += ' GROUP BY c.category_id, c.category_name, c.category_type ORDER BY total_amount DESC';

    const [rows] = await pool.execute(sql, params);
    return res.status(200).json({
      success: true,
      data: rows,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/reports/payment-method
 * Query params: month, year, start_date, end_date
 */
async function getPaymentMethodReport(req, res, next) {
  try {
    const userId = req.user.user_id;
    const { month, year, start_date, end_date } = req.query;

    let sql = `
      SELECT
        pm.payment_method_id,
        pm.method_name,
        COUNT(t.transaction_id) AS transaction_count,
        CAST(COALESCE(SUM(CASE WHEN c.category_type = 'INCOME' THEN t.amount ELSE 0 END), 0) AS DOUBLE) AS total_income,
        CAST(COALESCE(SUM(CASE WHEN c.category_type = 'EXPENSE' THEN t.amount ELSE 0 END), 0) AS DOUBLE) AS total_expense,
        CAST(COALESCE(SUM(t.amount), 0) AS DOUBLE) AS total_volume
      FROM Payment_Methods pm
      INNER JOIN Transactions t ON pm.payment_method_id = t.payment_method_id AND t.user_id = pm.user_id
      INNER JOIN Categories c ON t.category_id = c.category_id
      WHERE pm.user_id = ?
    `;
    const params = [userId];

    if (year && /^\d{4}$/.test(year)) {
      sql += ' AND YEAR(t.transaction_date) = ?';
      params.push(Number(year));
    }
    if (month && /^(0?[1-9]|1[0-2])$/.test(month)) {
      sql += ' AND MONTH(t.transaction_date) = ?';
      params.push(Number(month));
    }
    if (start_date && isValidDateString(start_date)) {
      sql += ' AND t.transaction_date >= ?';
      params.push(start_date);
    }
    if (end_date && isValidDateString(end_date)) {
      sql += ' AND t.transaction_date <= ?';
      params.push(end_date);
    }

    sql += ' GROUP BY pm.payment_method_id, pm.method_name ORDER BY total_volume DESC';

    const [rows] = await pool.execute(sql, params);
    return res.status(200).json({
      success: true,
      data: rows,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/reports/custom-date
 * Query params: start_date, end_date, category_id, type
 */
async function getCustomDateReport(req, res, next) {
  try {
    const userId = req.user.user_id;
    const { start_date, end_date, category_id, type } = req.query;

    if (start_date && !isValidDateString(start_date)) {
      return res.status(400).json({ success: false, message: 'Invalid start_date.' });
    }
    if (end_date && !isValidDateString(end_date)) {
      return res.status(400).json({ success: false, message: 'Invalid end_date.' });
    }

    let sql = `
      SELECT
        t.transaction_id,
        t.transaction_date,
        c.category_name,
        c.category_type,
        pm.method_name,
        CAST(t.amount AS DOUBLE) AS amount,
        t.description
      FROM Transactions t
      INNER JOIN Categories c ON t.category_id = c.category_id
      INNER JOIN Payment_Methods pm ON t.payment_method_id = pm.payment_method_id
      WHERE t.user_id = ?
    `;
    const params = [userId];

    if (start_date) {
      sql += ' AND t.transaction_date >= ?';
      params.push(start_date);
    }
    if (end_date) {
      sql += ' AND t.transaction_date <= ?';
      params.push(end_date);
    }
    if (category_id) {
      const catId = parsePositiveInt(category_id);
      if (catId) {
        sql += ' AND t.category_id = ?';
        params.push(catId);
      }
    }
    if (type && ['INCOME', 'EXPENSE'].includes(type.toUpperCase())) {
      sql += ' AND c.category_type = ?';
      params.push(type.toUpperCase());
    }

    sql += ' ORDER BY t.transaction_date DESC, t.transaction_id DESC';

    const [rows] = await pool.execute(sql, params);

    const summary = rows.reduce(
      (acc, row) => {
        if (row.category_type === 'INCOME') acc.total_income += row.amount;
        else acc.total_expense += row.amount;
        return acc;
      },
      { total_income: 0, total_expense: 0 }
    );
    summary.net_balance = summary.total_income - summary.total_expense;

    return res.status(200).json({
      success: true,
      data: {
        summary,
        transactions: rows,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getMonthlyReport,
  getCategoryReport,
  getPaymentMethodReport,
  getCustomDateReport,
};
