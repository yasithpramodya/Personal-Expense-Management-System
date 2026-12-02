const { pool } = require('../config/db');
const { normalizeBudgetMonth, parsePositiveInt } = require('../utils/validators');

/**
 * GET /api/budgets
 * Optional query param: month ('YYYY-MM' or 'YYYY-MM-01')
 * Calculates actual spending from Transactions for the matching category and month.
 */
async function getBudgets(req, res, next) {
  try {
    const userId = req.user.user_id;
    const { month } = req.query;

    let sql = `
      SELECT
        b.budget_id,
        b.category_id,
        c.category_name,
        DATE_FORMAT(b.budget_month, '%Y-%m') AS budget_month,
        b.budget_month AS budget_month_date,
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
      WHERE b.user_id = ?
    `;
    const params = [userId];

    if (month) {
      const normalized = normalizeBudgetMonth(month);
      if (!normalized) {
        return res.status(400).json({
          success: false,
          message: 'Invalid month format. Expected YYYY-MM.',
        });
      }
      sql += ' AND b.budget_month = ?';
      params.push(normalized);
    }

    sql += `
      GROUP BY b.budget_id, b.category_id, c.category_name, b.budget_month, b.budget_amount
      ORDER BY b.budget_month DESC, usage_percentage DESC, c.category_name ASC
    `;

    const [rows] = await pool.execute(sql, params);
    const enriched = rows.map((row) => {
      const pct = Number(row.usage_percentage) || 0;
      let status = 'ok';
      if (pct >= 100) status = 'exceeded';
      else if (pct >= 80) status = 'warning';
      return {
        ...row,
        usage_percentage: pct,
        status,
      };
    });

    return res.status(200).json({
      success: true,
      data: enriched,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/budgets
 */
async function createBudget(req, res, next) {
  try {
    const userId = req.user.user_id;
    const categoryId = parsePositiveInt(req.body.category_id);
    const budgetAmount = Number(req.body.budget_amount);
    const normalizedMonth = normalizeBudgetMonth(req.body.budget_month);

    if (!categoryId) {
      return res.status(400).json({ success: false, message: 'Valid expense category is required.' });
    }
    if (!normalizedMonth) {
      return res.status(400).json({ success: false, message: 'Valid budget month (YYYY-MM) is required.' });
    }

    // Verify category belongs to user and is an EXPENSE category
    const [cats] = await pool.execute(
      'SELECT category_id, category_type FROM Categories WHERE category_id = ? AND user_id = ?',
      [categoryId, userId]
    );
    if (cats.length === 0) {
      return res.status(400).json({ success: false, message: 'Selected category not found.' });
    }
    if (cats[0].category_type !== 'EXPENSE') {
      return res.status(400).json({
        success: false,
        message: 'Budgets can only be created for EXPENSE categories.',
      });
    }

    const [result] = await pool.execute(
      'INSERT INTO Budgets (user_id, category_id, budget_month, budget_amount) VALUES (?, ?, ?, ?)',
      [userId, categoryId, normalizedMonth, budgetAmount.toFixed(2)]
    );

    return res.status(201).json({
      success: true,
      message: 'Monthly budget created successfully.',
      data: {
        budget_id: result.insertId,
        category_id: categoryId,
        budget_month: normalizedMonth.slice(0, 7),
        budget_amount: budgetAmount,
      },
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'A budget already exists for this category in the selected month.',
      });
    }
    next(err);
  }
}

/**
 * PUT /api/budgets/:id
 */
async function updateBudget(req, res, next) {
  try {
    const userId = req.user.user_id;
    const budgetId = parsePositiveInt(req.params.id);
    if (!budgetId) {
      return res.status(400).json({ success: false, message: 'Invalid budget ID.' });
    }

    const [existing] = await pool.execute(
      'SELECT budget_id FROM Budgets WHERE budget_id = ? AND user_id = ?',
      [budgetId, userId]
    );
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Budget not found.' });
    }

    const categoryId = parsePositiveInt(req.body.category_id);
    const budgetAmount = Number(req.body.budget_amount);
    const normalizedMonth = normalizeBudgetMonth(req.body.budget_month);

    if (!categoryId || !normalizedMonth) {
      return res.status(400).json({
        success: false,
        message: 'Valid expense category and budget month (YYYY-MM) are required.',
      });
    }

    const [cats] = await pool.execute(
      'SELECT category_id, category_type FROM Categories WHERE category_id = ? AND user_id = ?',
      [categoryId, userId]
    );
    if (cats.length === 0 || cats[0].category_type !== 'EXPENSE') {
      return res.status(400).json({
        success: false,
        message: 'Budgets must reference a valid EXPENSE category.',
      });
    }

    await pool.execute(
      `UPDATE Budgets
       SET category_id = ?, budget_month = ?, budget_amount = ?
       WHERE budget_id = ? AND user_id = ?`,
      [categoryId, normalizedMonth, budgetAmount.toFixed(2), budgetId, userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Budget updated successfully.',
      data: {
        budget_id: budgetId,
        category_id: categoryId,
        budget_month: normalizedMonth.slice(0, 7),
        budget_amount: budgetAmount,
      },
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'A budget already exists for this category in the selected month.',
      });
    }
    next(err);
  }
}

/**
 * DELETE /api/budgets/:id
 */
async function deleteBudget(req, res, next) {
  try {
    const userId = req.user.user_id;
    const budgetId = parsePositiveInt(req.params.id);
    if (!budgetId) {
      return res.status(400).json({ success: false, message: 'Invalid budget ID.' });
    }

    const [result] = await pool.execute(
      'DELETE FROM Budgets WHERE budget_id = ? AND user_id = ?',
      [budgetId, userId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Budget not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Budget deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getBudgets,
  createBudget,
  updateBudget,
  deleteBudget,
};
