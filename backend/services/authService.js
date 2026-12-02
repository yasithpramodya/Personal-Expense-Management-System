const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

const DEFAULT_INCOME_CATEGORIES = [
  'Salary',
  'Freelancing',
  'Business',
  'Investments',
  'Other Income',
];

const DEFAULT_EXPENSE_CATEGORIES = [
  'Food',
  'Transport',
  'Education',
  'Shopping',
  'Bills',
  'Entertainment',
  'Healthcare',
  'Rent',
  'Other Expenses',
];

const DEFAULT_PAYMENT_METHODS = [
  'Cash',
  'Bank Transfer',
  'Debit Card',
  'Credit Card',
  'Mobile Payment',
];

function generateJwtToken(user) {
  return jwt.sign(
    {
      user_id: user.user_id,
      email: user.email,
      full_name: user.full_name,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

/**
 * Registers a new user and seeds default categories & payment methods
 * inside a single atomic database transaction.
 */
async function registerUserWithDefaults({ full_name, email, password }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // Check for duplicate email
    const [existing] = await connection.execute(
      'SELECT user_id FROM Users WHERE email = ?',
      [email]
    );
    if (existing.length > 0) {
      const err = new Error('An account with this email address already exists.');
      err.statusCode = 409;
      throw err;
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [userResult] = await connection.execute(
      'INSERT INTO Users (full_name, email, password_hash) VALUES (?, ?, ?)',
      [full_name, email, passwordHash]
    );
    const userId = userResult.insertId;

    // Seed default income & expense categories
    const categoryValues = [
      ...DEFAULT_INCOME_CATEGORIES.map((name) => [userId, name, 'INCOME']),
      ...DEFAULT_EXPENSE_CATEGORIES.map((name) => [userId, name, 'EXPENSE']),
    ];
    await connection.query(
      'INSERT INTO Categories (user_id, category_name, category_type) VALUES ?',
      [categoryValues]
    );

    // Seed default payment methods
    const pmValues = DEFAULT_PAYMENT_METHODS.map((name) => [userId, name]);
    await connection.query(
      'INSERT INTO Payment_Methods (user_id, method_name) VALUES ?',
      [pmValues]
    );

    await connection.commit();

    const user = {
      user_id: userId,
      full_name,
      email,
    };
    const token = generateJwtToken(user);

    return { user, token };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

module.exports = {
  generateJwtToken,
  registerUserWithDefaults,
};
