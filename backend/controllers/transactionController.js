const { pool } = require('../config/db');
const { parsePositiveInt, isValidDateString } = require('../utils/validators');

/**
 * GET /api/transactions
 * Supports filtering by: type, category_id, payment_method_id, start_date, end_date, search, limit
 */
async function getTransactions(req, res, next) {
  try {
    const userId = req.user.user_id;
    const {
      type,
      category_id,
      payment_method_id,
      start_date,
      end_date,
      search,
      limit,
    } = req.query;

    let sql = `
      SELECT
        t.transaction_id,
        t.category_id,
        c.category_name,
        c.category_type,
        t.payment_method_id,
        pm.method_name,
        CAST(t.amount AS DOUBLE) AS amount,
        t.transaction_date,
        t.description,
        t.created_at
      FROM Transactions t
      INNER JOIN Categories c ON t.category_id = c.category_id
      INNER JOIN Payment_Methods pm ON t.payment_method_id = pm.payment_method_id
      WHERE t.user_id = ?
    `;
    const params = [userId];

    if (type && ['INCOME', 'EXPENSE'].includes(type.toUpperCase())) {
      sql += ' AND c.category_type = ?';
      params.push(type.toUpperCase());
    }

    if (category_id) {
      const catId = parsePositiveInt(category_id);
      if (catId) {
        sql += ' AND t.category_id = ?';
        params.push(catId);
      }
    }

    if (payment_method_id) {
      const pmId = parsePositiveInt(payment_method_id);
      if (pmId) {
        sql += ' AND t.payment_method_id = ?';
        params.push(pmId);
      }
    }

    if (start_date && isValidDateString(start_date)) {
      sql += ' AND t.transaction_date >= ?';
      params.push(start_date);
    }

    if (end_date && isValidDateString(end_date)) {
      sql += ' AND t.transaction_date <= ?';
      params.push(end_date);
    }

    if (search && search.trim()) {
      sql += ' AND (t.description LIKE ? OR c.category_name LIKE ? OR pm.method_name LIKE ?)';
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }

    sql += ' ORDER BY t.transaction_date DESC, t.transaction_id DESC';

    if (limit) {
      const parsedLimit = parsePositiveInt(limit);
      if (parsedLimit && parsedLimit <= 500) {
        sql += ' LIMIT ?';
        params.push(parsedLimit);
      }
    }

    const [rows] = await pool.query(sql, params);
    return res.status(200).json({
      success: true,
      data: rows,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/transactions/:id
 */
async function getTransactionById(req, res, next) {
  try {
    const userId = req.user.user_id;
    const txId = parsePositiveInt(req.params.id);
    if (!txId) {
      return res.status(400).json({ success: false, message: 'Invalid transaction ID.' });
    }

    const [rows] = await pool.execute(
      `SELECT
        t.transaction_id,
        t.category_id,
        c.category_name,
        c.category_type,
        t.payment_method_id,
        pm.method_name,
        CAST(t.amount AS DOUBLE) AS amount,
        t.transaction_date,
        t.description,
        t.created_at
      FROM Transactions t
      INNER JOIN Categories c ON t.category_id = c.category_id
      INNER JOIN Payment_Methods pm ON t.payment_method_id = pm.payment_method_id
      WHERE t.transaction_id = ? AND t.user_id = ?`,
      [txId, userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Transaction not found.' });
    }

    return res.status(200).json({
      success: true,
      data: rows[0],
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Verifies that category_id and payment_method_id exist and belong to userId.
 */
async function verifyTransactionReferences(userId, categoryId, paymentMethodId, expectedType) {
  const [cats] = await pool.execute(
    'SELECT category_id, category_type FROM Categories WHERE category_id = ? AND user_id = ?',
    [categoryId, userId]
  );
  if (cats.length === 0) {
    return { error: 'Selected category does not exist or does not belong to you.', status: 400 };
  }
  if (expectedType && cats[0].category_type !== expectedType) {
    return { error: `Selected category must be of type ${expectedType}.`, status: 400 };
  }

  const [pms] = await pool.execute(
    'SELECT payment_method_id FROM Payment_Methods WHERE payment_method_id = ? AND user_id = ?',
    [paymentMethodId, userId]
  );
  if (pms.length === 0) {
    return { error: 'Selected payment method does not exist or does not belong to you.', status: 400 };
  }

  return { ok: true };
}

/**
 * POST /api/transactions
 */
async function createTransaction(req, res, next) {
  try {
    const userId = req.user.user_id;
    const categoryId = parsePositiveInt(req.body.category_id);
    const paymentMethodId = parsePositiveInt(req.body.payment_method_id);
    const amount = Number(req.body.amount);
    const transactionDate = req.body.transaction_date;
    const description = req.body.description ? req.body.description.trim() : null;
    const expectedType = req.body.expected_type ? req.body.expected_type.toUpperCase() : null;

    if (!categoryId || !paymentMethodId) {
      return res.status(400).json({
        success: false,
        message: 'Valid category and payment method are required.',
      });
    }

    const refCheck = await verifyTransactionReferences(userId, categoryId, paymentMethodId, expectedType);
    if (refCheck.error) {
      return res.status(refCheck.status).json({ success: false, message: refCheck.error });
    }

    const [result] = await pool.execute(
      `INSERT INTO Transactions (user_id, category_id, payment_method_id, amount, transaction_date, description)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, categoryId, paymentMethodId, amount.toFixed(2), transactionDate, description]
    );

    const [created] = await pool.execute(
      `SELECT
        t.transaction_id,
        t.category_id,
        c.category_name,
        c.category_type,
        t.payment_method_id,
        pm.method_name,
        CAST(t.amount AS DOUBLE) AS amount,
        t.transaction_date,
        t.description,
        t.created_at
      FROM Transactions t
      INNER JOIN Categories c ON t.category_id = c.category_id
      INNER JOIN Payment_Methods pm ON t.payment_method_id = pm.payment_method_id
      WHERE t.transaction_id = ? AND t.user_id = ?`,
      [result.insertId, userId]
    );

    return res.status(201).json({
      success: true,
      message: 'Transaction recorded successfully.',
      data: created[0],
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/transactions/:id
 */
async function updateTransaction(req, res, next) {
  try {
    const userId = req.user.user_id;
    const txId = parsePositiveInt(req.params.id);
    if (!txId) {
      return res.status(400).json({ success: false, message: 'Invalid transaction ID.' });
    }

    const [existing] = await pool.execute(
      'SELECT transaction_id FROM Transactions WHERE transaction_id = ? AND user_id = ?',
      [txId, userId]
    );
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Transaction not found.' });
    }

    const categoryId = parsePositiveInt(req.body.category_id);
    const paymentMethodId = parsePositiveInt(req.body.payment_method_id);
    const amount = Number(req.body.amount);
    const transactionDate = req.body.transaction_date;
    const description = req.body.description ? req.body.description.trim() : null;
    const expectedType = req.body.expected_type ? req.body.expected_type.toUpperCase() : null;

    if (!categoryId || !paymentMethodId) {
      return res.status(400).json({
        success: false,
        message: 'Valid category and payment method are required.',
      });
    }

    const refCheck = await verifyTransactionReferences(userId, categoryId, paymentMethodId, expectedType);
    if (refCheck.error) {
      return res.status(refCheck.status).json({ success: false, message: refCheck.error });
    }

    await pool.execute(
      `UPDATE Transactions
       SET category_id = ?, payment_method_id = ?, amount = ?, transaction_date = ?, description = ?
       WHERE transaction_id = ? AND user_id = ?`,
      [categoryId, paymentMethodId, amount.toFixed(2), transactionDate, description, txId, userId]
    );

    const [updated] = await pool.execute(
      `SELECT
        t.transaction_id,
        t.category_id,
        c.category_name,
        c.category_type,
        t.payment_method_id,
        pm.method_name,
        CAST(t.amount AS DOUBLE) AS amount,
        t.transaction_date,
        t.description,
        t.created_at
      FROM Transactions t
      INNER JOIN Categories c ON t.category_id = c.category_id
      INNER JOIN Payment_Methods pm ON t.payment_method_id = pm.payment_method_id
      WHERE t.transaction_id = ? AND t.user_id = ?`,
      [txId, userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Transaction updated successfully.',
      data: updated[0],
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/transactions/:id
 */
async function deleteTransaction(req, res, next) {
  try {
    const userId = req.user.user_id;
    const txId = parsePositiveInt(req.params.id);
    if (!txId) {
      return res.status(400).json({ success: false, message: 'Invalid transaction ID.' });
    }

    const [result] = await pool.execute(
      'DELETE FROM Transactions WHERE transaction_id = ? AND user_id = ?',
      [txId, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Transaction not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Transaction deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
};
