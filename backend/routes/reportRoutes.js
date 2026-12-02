const express = require('express');
const reportController = require('../controllers/reportController');
const authenticateToken = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authenticateToken);

router.get('/monthly', reportController.getMonthlyReport);
router.get('/category', reportController.getCategoryReport);
router.get('/payment-method', reportController.getPaymentMethodReport);
router.get('/custom-date', reportController.getCustomDateReport);

module.exports = router;
