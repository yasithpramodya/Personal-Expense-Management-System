const { pool } = require('../config/db');
const { parsePositiveInt } = require('../utils/validators');

/**
 * GET /api/categories
 * Optional query params: type ('INCOME' | 'EXPENSE'), search
 */
async function getCategories(req, res, next) {
  try {
    const userId = req.user.user_id;
    const { type, search } = req.query;

    let sql = `
      SELECT
        c.category_id,
        c.category_name,
        c.category_type,
        COUNT(DISTINCT t.transaction_id) AS transaction_count,
        COUNT(DISTINCT b.budget_id) AS budget_count
      FROM Categories c
      LEFT JOIN Transactions t ON c.category_id = t.category_id AND t.user_id = c.user_id
      LEFT JOIN Budgets b ON c.category_id = b.category_id AND b.user_id = c.user_id
      WHERE c.user_id = ?
    `;
    const params = [userId];

    if (type && ['INCOME', 'EXPENSE'].includes(type.toUpperCase())) {
      sql += ' AND c.category_type = ?';
      params.push(type.toUpperCase());
    }

    if (search && search.trim()) {
      sql += ' AND c.category_name LIKE ?';
      params.push(`%${search.trim()}%`);
    }

    sql += ' GROUP BY c.category_id, c.category_name, c.category_type ORDER BY c.category_type ASC, c.category_name ASC';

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
 * POST /api/categories
 */
async function createCategory(req, res, next) {
  try {
    const userId = req.user.user_id;
    const categoryName = req.body.category_name.trim();
    const categoryType = req.body.category_type.toUpperCase();

    const [result] = await pool.execute(
      'INSERT INTO Categories (user_id, category_name, category_type) VALUES (?, ?, ?)',
      [userId, categoryName, categoryType]
    );

    return res.status(201).json({
      success: true,
      message: 'Category created successfully.',
      data: {
        category_id: result.insertId,
        category_name: categoryName,
        category_type: categoryType,
      },
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'A category with this name and type already exists.',
      });
    }
    next(err);
  }
}

/**
 * PUT /api/categories/:id
 */
async function updateCategory(req, res, next) {
  try {
    const userId = req.user.user_id;
    const categoryId = parsePositiveInt(req.params.id);
    if (!categoryId) {
      return res.status(400).json({ success: false, message: 'Invalid category ID.' });
    }

    const [existing] = await pool.execute(
      'SELECT category_id, category_type FROM Categories WHERE category_id = ? AND user_id = ?',
      [categoryId, userId]
    );
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    const categoryName = req.body.category_name.trim();
    const categoryType = req.body.category_type.toUpperCase();

    // Prevent switching category_type if budgets or transactions already reference it
    if (existing[0].category_type !== categoryType) {
      const [usage] = await pool.execute(
        `SELECT
          (SELECT COUNT(*) FROM Transactions WHERE category_id = ? AND user_id = ?) AS tx_count,
          (SELECT COUNT(*) FROM Budgets WHERE category_id = ? AND user_id = ?) AS budget_count`,
        [categoryId, userId, categoryId, userId]
      );
      if (usage[0].tx_count > 0 || usage[0].budget_count > 0) {
        return res.status(409).json({
          success: false,
          message: 'Cannot change category type while it is referenced by existing transactions or budgets.',
        });
      }
    }

    await pool.execute(
      'UPDATE Categories SET category_name = ?, category_type = ? WHERE category_id = ? AND user_id = ?',
      [categoryName, categoryType, categoryId, userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Category updated successfully.',
      data: {
        category_id: categoryId,
        category_name: categoryName,
        category_type: categoryType,
      },
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'A category with this name and type already exists.',
      });
    }
    next(err);
  }
}

/**
 * DELETE /api/categories/:id
 * Prevents deleting categories that are still referenced by transactions or budgets.
 */
async function deleteCategory(req, res, next) {
  try {
    const userId = req.user.user_id;
    const categoryId = parsePositiveInt(req.params.id);
    if (!categoryId) {
      return res.status(400).json({ success: false, message: 'Invalid category ID.' });
    }

    const [existing] = await pool.execute(
      'SELECT category_id FROM Categories WHERE category_id = ? AND user_id = ?',
      [categoryId, userId]
    );
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    const [usage] = await pool.execute(
      `SELECT
        (SELECT COUNT(*) FROM Transactions WHERE category_id = ? AND user_id = ?) AS tx_count,
        (SELECT COUNT(*) FROM Budgets WHERE category_id = ? AND user_id = ?) AS budget_count`,
      [categoryId, userId, categoryId, userId]
    );

    if (usage[0].tx_count > 0 || usage[0].budget_count > 0) {
      return res.status(409).json({
        success: false,
        message: 'Cannot delete this category because it is currently used by existing transactions or budgets.',
      });
    }

    await pool.execute(
      'DELETE FROM Categories WHERE category_id = ? AND user_id = ?',
      [categoryId, userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Category deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
