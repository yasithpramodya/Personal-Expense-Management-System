const express = require('express');
const { body } = require('express-validator');
const budgetController = require('../controllers/budgetController');
const authenticateToken = require('../middleware/authMiddleware');
const handleValidationErrors = require('../middleware/validateMiddleware');
const { normalizeBudgetMonth } = require('../utils/validators');

const router = express.Router();
router.use(authenticateToken);

const budgetValidation = [
  body('category_id')
    .isInt({ gt: 0 })
    .withMessage('Please select a valid expense category.'),
  body('budget_month')
    .notEmpty()
    .withMessage('Budget month is required.')
    .custom((val) => Boolean(normalizeBudgetMonth(val)))
    .withMessage('Budget month must be in YYYY-MM format.'),
  body('budget_amount')
    .isFloat({ gt: 0 })
    .withMessage('Budget amount must be greater than zero.'),
  handleValidationErrors,
];

router.get('/', budgetController.getBudgets);
router.post('/', budgetValidation, budgetController.createBudget);
router.put('/:id', budgetValidation, budgetController.updateBudget);
router.delete('/:id', budgetController.deleteBudget);

module.exports = router;
