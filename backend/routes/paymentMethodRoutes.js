const express = require('express');
const { body } = require('express-validator');
const paymentMethodController = require('../controllers/paymentMethodController');
const authenticateToken = require('../middleware/authMiddleware');
const handleValidationErrors = require('../middleware/validateMiddleware');

const router = express.Router();
router.use(authenticateToken);

const pmValidation = [
  body('method_name')
    .trim()
    .notEmpty()
    .withMessage('Payment method name is required.')
    .isLength({ max: 50 })
    .withMessage('Payment method name cannot exceed 50 characters.'),
  handleValidationErrors,
];

router.get('/', paymentMethodController.getPaymentMethods);
router.post('/', pmValidation, paymentMethodController.createPaymentMethod);
router.put('/:id', pmValidation, paymentMethodController.updatePaymentMethod);
router.delete('/:id', paymentMethodController.deletePaymentMethod);

module.exports = router;
