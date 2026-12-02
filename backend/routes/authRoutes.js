const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const authenticateToken = require('../middleware/authMiddleware');
const handleValidationErrors = require('../middleware/validateMiddleware');

const router = express.Router();

router.post(
  '/register',
  [
    body('full_name')
      .trim()
      .notEmpty()
      .withMessage('Full name is required.')
      .isLength({ min: 2, max: 100 })
      .withMessage('Full name must be between 2 and 100 characters.'),
    body('email')
      .trim()
      .notEmpty()
      .withMessage('Email address is required.')
      .isEmail()
      .withMessage('Please enter a valid email address.')
      .isLength({ max: 150 }),
    body('password')
      .notEmpty()
      .withMessage('Password is required.')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long.'),
    body('confirm_password')
      .notEmpty()
      .withMessage('Please confirm your password.')
      .custom((value, { req }) => value === req.body.password)
      .withMessage('Passwords do not match.'),
    handleValidationErrors,
  ],
  authController.register
);

router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Valid email is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
    handleValidationErrors,
  ],
  authController.login
);

router.get('/profile', authenticateToken, authController.getProfile);

router.put(
  '/profile',
  authenticateToken,
  [
    body('full_name')
      .trim()
      .notEmpty()
      .withMessage('Full name is required.')
      .isLength({ min: 2, max: 100 })
      .withMessage('Full name must be between 2 and 100 characters.'),
    handleValidationErrors,
  ],
  authController.updateProfile
);

router.put(
  '/password',
  authenticateToken,
  [
    body('current_password').notEmpty().withMessage('Current password is required.'),
    body('new_password')
      .isLength({ min: 6 })
      .withMessage('New password must be at least 6 characters long.'),
    handleValidationErrors,
  ],
  authController.changePassword
);

module.exports = router;
