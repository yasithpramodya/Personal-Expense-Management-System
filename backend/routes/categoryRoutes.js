const express = require('express');
const { body } = require('express-validator');
const categoryController = require('../controllers/categoryController');
const authenticateToken = require('../middleware/authMiddleware');
const handleValidationErrors = require('../middleware/validateMiddleware');

const router = express.Router();
router.use(authenticateToken);

const categoryValidation = [
  body('category_name')
    .trim()
    .notEmpty()
    .withMessage('Category name is required.')
    .isLength({ max: 100 })
    .withMessage('Category name cannot exceed 100 characters.'),
  body('category_type')
    .trim()
    .toUpperCase()
    .isIn(['INCOME', 'EXPENSE'])
    .withMessage('Category type must be INCOME or EXPENSE.'),
  handleValidationErrors,
];

router.get('/', categoryController.getCategories);
router.post('/', categoryValidation, categoryController.createCategory);
router.put('/:id', categoryValidation, categoryController.updateCategory);
router.delete('/:id', categoryController.deleteCategory);

module.exports = router;
