const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const authenticateToken = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authenticateToken);

router.get('/summary', dashboardController.getDashboardSummary);
router.get('/monthly-summary', dashboardController.getMonthlySummary);
router.get('/category-expenses', dashboardController.getCategoryExpenses);

module.exports = router;
