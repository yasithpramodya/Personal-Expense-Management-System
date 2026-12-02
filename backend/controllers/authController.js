const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const { generateJwtToken, registerUserWithDefaults } = require('../services/authService');

/**
 * POST /api/auth/register
 */
async function register(req, res, next) {
  try {
    const full_name = req.body.full_name.trim();
    const email = req.body.email.trim().toLowerCase();
    const password = req.body.password;

    const { user, token } = await registerUserWithDefaults({
      full_name,
      email,
      password,
    });

    return res.status(201).json({
      success: true,
      message: 'Registration successful.',
      data: {
        token,
        user,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/login
 */
async function login(req, res, next) {
  try {
    const email = req.body.email.trim().toLowerCase();
    const password = req.body.password;

    const [rows] = await pool.execute(
      'SELECT user_id, full_name, email, password_hash, created_at FROM Users WHERE email = ?',
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const userRecord = rows[0];
    const isPasswordValid = await bcrypt.compare(password, userRecord.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const user = {
      user_id: userRecord.user_id,
      full_name: userRecord.full_name,
      email: userRecord.email,
      created_at: userRecord.created_at,
    };
    const token = generateJwtToken(user);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: {
        token,
        user,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/auth/profile
 */
async function getProfile(req, res, next) {
  try {
    const [rows] = await pool.execute(
      'SELECT user_id, full_name, email, created_at FROM Users WHERE user_id = ?',
      [req.user.user_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User profile not found.',
      });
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
 * PUT /api/auth/profile
 */
async function updateProfile(req, res, next) {
  try {
    const full_name = req.body.full_name.trim();
    await pool.execute(
      'UPDATE Users SET full_name = ? WHERE user_id = ?',
      [full_name, req.user.user_id]
    );

    const [rows] = await pool.execute(
      'SELECT user_id, full_name, email, created_at FROM Users WHERE user_id = ?',
      [req.user.user_id]
    );

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data: rows[0],
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/auth/password
 */
async function changePassword(req, res, next) {
  try {
    const { current_password, new_password } = req.body;
    const [rows] = await pool.execute(
      'SELECT password_hash FROM Users WHERE user_id = ?',
      [req.user.user_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const isMatch = await bcrypt.compare(current_password, rows[0].password_hash);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    const newHash = await bcrypt.hash(new_password, 10);
    await pool.execute(
      'UPDATE Users SET password_hash = ? WHERE user_id = ?',
      [newHash, req.user.user_id]
    );

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully.',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
  changePassword,
};
