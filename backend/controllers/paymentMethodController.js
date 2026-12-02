const { pool } = require('../config/db');
const { parsePositiveInt } = require('../utils/validators');

/**
 * GET /api/payment-methods
 */
async function getPaymentMethods(req, res, next) {
  try {
    const userId = req.user.user_id;
    const { search } = req.query;

    let sql = `
      SELECT
        pm.payment_method_id,
        pm.method_name,
        COUNT(t.transaction_id) AS transaction_count
      FROM Payment_Methods pm
      LEFT JOIN Transactions t ON pm.payment_method_id = t.payment_method_id AND t.user_id = pm.user_id
      WHERE pm.user_id = ?
    `;
    const params = [userId];

    if (search && search.trim()) {
      sql += ' AND pm.method_name LIKE ?';
      params.push(`%${search.trim()}%`);
    }

    sql += ' GROUP BY pm.payment_method_id, pm.method_name ORDER BY pm.method_name ASC';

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
 * POST /api/payment-methods
 */
async function createPaymentMethod(req, res, next) {
  try {
    const userId = req.user.user_id;
    const methodName = req.body.method_name.trim();

    const [result] = await pool.execute(
      'INSERT INTO Payment_Methods (user_id, method_name) VALUES (?, ?)',
      [userId, methodName]
    );

    return res.status(201).json({
      success: true,
      message: 'Payment method created successfully.',
      data: {
        payment_method_id: result.insertId,
        method_name: methodName,
      },
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'A payment method with this name already exists.',
      });
    }
    next(err);
  }
}

/**
 * PUT /api/payment-methods/:id
 */
async function updatePaymentMethod(req, res, next) {
  try {
    const userId = req.user.user_id;
    const pmId = parsePositiveInt(req.params.id);
    if (!pmId) {
      return res.status(400).json({ success: false, message: 'Invalid payment method ID.' });
    }

    const [existing] = await pool.execute(
      'SELECT payment_method_id FROM Payment_Methods WHERE payment_method_id = ? AND user_id = ?',
      [pmId, userId]
    );
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Payment method not found.' });
    }

    const methodName = req.body.method_name.trim();
    await pool.execute(
      'UPDATE Payment_Methods SET method_name = ? WHERE payment_method_id = ? AND user_id = ?',
      [methodName, pmId, userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Payment method updated successfully.',
      data: {
        payment_method_id: pmId,
        method_name: methodName,
      },
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'A payment method with this name already exists.',
      });
    }
    next(err);
  }
}

/**
 * DELETE /api/payment-methods/:id
 */
async function deletePaymentMethod(req, res, next) {
  try {
    const userId = req.user.user_id;
    const pmId = parsePositiveInt(req.params.id);
    if (!pmId) {
      return res.status(400).json({ success: false, message: 'Invalid payment method ID.' });
    }

    const [existing] = await pool.execute(
      'SELECT payment_method_id FROM Payment_Methods WHERE payment_method_id = ? AND user_id = ?',
      [pmId, userId]
    );
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Payment method not found.' });
    }

    const [usage] = await pool.execute(
      'SELECT COUNT(*) AS tx_count FROM Transactions WHERE payment_method_id = ? AND user_id = ?',
      [pmId, userId]
    );
    if (usage[0].tx_count > 0) {
      return res.status(409).json({
        success: false,
        message: 'Cannot delete this payment method because it is used by existing transactions.',
      });
    }

    await pool.execute(
      'DELETE FROM Payment_Methods WHERE payment_method_id = ? AND user_id = ?',
      [pmId, userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Payment method deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getPaymentMethods,
  createPaymentMethod,
  updatePaymentMethod,
  deletePaymentMethod,
};
