const express = require('express');
const { body } = require('express-validator');
const {
  getEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  deleteEmployee,
} = require('../controllers/employeeController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { DEPARTMENTS, STATUSES } = require('../models/Employee');

const router = express.Router();

const employeeValidation = [
  body('employeeId').trim().notEmpty().withMessage('Employee ID is required'),
  body('fullName')
    .trim()
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ min: 2 })
    .withMessage('Full name must be at least 2 characters'),
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('phone').trim().notEmpty().withMessage('Phone number is required'),
  body('department')
    .notEmpty()
    .withMessage('Department is required')
    .isIn(DEPARTMENTS)
    .withMessage(`Department must be one of: ${DEPARTMENTS.join(', ')}`),
  body('designation').trim().notEmpty().withMessage('Designation is required'),
  body('joiningDate').isISO8601().withMessage('Valid joining date is required'),
  body('salary').isFloat({ min: 0 }).withMessage('Salary must be a non-negative number'),
  body('status')
    .optional()
    .isIn(STATUSES)
    .withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
];

const employeeUpdateValidation = [
  body('employeeId').optional().trim().notEmpty().withMessage('Employee ID cannot be empty'),
  body('fullName')
    .optional()
    .trim()
    .isLength({ min: 2 })
    .withMessage('Full name must be at least 2 characters'),
  body('email').optional().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('phone').optional().trim().notEmpty().withMessage('Phone number cannot be empty'),
  body('department')
    .optional()
    .isIn(DEPARTMENTS)
    .withMessage(`Department must be one of: ${DEPARTMENTS.join(', ')}`),
  body('designation')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Designation cannot be empty'),
  body('joiningDate').optional().isISO8601().withMessage('Valid joining date is required'),
  body('salary')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Salary must be a non-negative number'),
  body('status')
    .optional()
    .isIn(STATUSES)
    .withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
];

router.use(protect);

router.route('/').get(getEmployees).post(employeeValidation, validate, createEmployee);

router
  .route('/:id')
  .get(getEmployee)
  .put(employeeUpdateValidation, validate, updateEmployee)
  .delete(deleteEmployee);

module.exports = router;
