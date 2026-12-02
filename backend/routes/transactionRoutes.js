const express = require('express');
const { body } = require('express-validator');
const transactionController = require('../controllers/transactionController');
const authenticateToken = require('../middleware/authMiddleware');
const handleValidationErrors = require('../middleware/validateMiddleware');
const { isValidDateString } = require('../utils/validators');

const router = express.Router();
router.use(authenticateToken);

const transactionValidation = [
  body('category_id')
    .isInt({ gt: 0 })
    .withMessage('Please select a valid category.'),
  body('payment_method_id')
    .isInt({ gt: 0 })
    .withMessage('Please select a valid payment method.'),
  body('amount')
    .isFloat({ gt: 0 })
    .withMessage('Amount must be greater than zero.'),
  body('transaction_date')
    .notEmpty()
    .withMessage('Transaction date is required.')
    .custom((val) => isValidDateString(val))
    .withMessage('Please provide a valid date in YYYY-MM-DD format.'),
  body('description')
    .optional({ nullable: true })
    .isLength({ max: 255 })
    .withMessage('Description cannot exceed 255 characters.'),
  handleValidationErrors,
];

router.get('/', transactionController.getTransactions);
router.get('/:id', transactionController.getTransactionById);
router.post('/', transactionValidation, transactionController.createTransaction);
router.put('/:id', transactionValidation, transactionController.updateTransaction);
router.delete('/:id', transactionController.deleteTransaction);

module.exports = router;
