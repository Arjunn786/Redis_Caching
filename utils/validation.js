/**
 * Validation schemas and utilities
 */
const Joi = require('joi');

// Book validation schema
const bookSchema = Joi.object({
  title: Joi.string().trim().max(200).required()
    .messages({
      'string.empty': 'Book title is required',
      'string.max': 'Book title cannot exceed 200 characters'
    }),
  author: Joi.string().trim().max(100).required()
    .messages({
      'string.empty': 'Author name is required',
      'string.max': 'Author name cannot exceed 100 characters'
    }),
  isbn: Joi.string().trim().optional().allow('')
    .pattern(/^(?:ISBN(?:-1[03])?:? )?(?=[0-9X]{10}$|(?=(?:[0-9]+[- ]){3})[- 0-9X]{13}$|97[89][0-9]{10}$|(?=(?:[0-9]+[- ]){4})[- 0-9]{17}$)(?:97[89][- ]?)?[0-9]{1,5}[- ]?[0-9]+[- ]?[0-9]+[- ]?[0-9X]$/)
    .messages({
      'string.pattern.base': 'Please enter a valid ISBN format'
    }),
  genre: Joi.string().trim().max(50).optional(),
  publishedYear: Joi.number().integer().min(1000).max(new Date().getFullYear() + 10).optional()
    .messages({
      'number.min': 'Published year must be at least 1000',
      'number.max': `Published year cannot be more than ${new Date().getFullYear() + 10}`
    }),
  description: Joi.string().trim().max(1000).optional()
    .messages({
      'string.max': 'Description cannot exceed 1000 characters'
    }),
  price: Joi.number().min(0).optional()
    .messages({
      'number.min': 'Price cannot be negative'
    }),
  stock: Joi.number().integer().min(0).optional()
    .messages({
      'number.min': 'Stock cannot be negative'
    })
});

// User signup validation schema
const signupSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(30).required()
    .messages({
      'string.alphanum': 'Username must contain only alphanumeric characters',
      'string.min': 'Username must be at least 3 characters long',
      'string.max': 'Username cannot exceed 30 characters',
      'string.empty': 'Username is required'
    }),
  email: Joi.string().email().required()
    .messages({
      'string.email': 'Please enter a valid email address',
      'string.empty': 'Email is required'
    }),
  password: Joi.string().min(6).required()
    .messages({
      'string.min': 'Password must be at least 6 characters long',
      'string.empty': 'Password is required'
    })
});

// User login validation schema
const loginSchema = Joi.object({
  email: Joi.string().email().required()
    .messages({
      'string.email': 'Please enter a valid email address',
      'string.empty': 'Email is required'
    }),
  password: Joi.string().required()
    .messages({
      'string.empty': 'Password is required'
    })
});

// Bulk books validation schema
const bulkBooksSchema = Joi.array().items(bookSchema).min(1).max(100)
  .messages({
    'array.min': 'At least one book is required',
    'array.max': 'Cannot process more than 100 books at once'
  });

// MongoDB ObjectId validation
const objectIdSchema = Joi.string().pattern(/^[0-9a-fA-F]{24}$/)
  .messages({
    'string.pattern.base': 'Invalid ID format'
  });

/**
 * Validate request body against schema
 * @param {Object} data - Data to validate
 * @param {Object} schema - Joi schema
 * @returns {Object} Validation result
 */
const validateData = (data, schema) => {
  const { error, value } = schema.validate(data, {
    abortEarly: false, // Show all validation errors
    stripUnknown: true, // Remove unknown fields
    convert: true // Convert strings to numbers where appropriate
  });

  if (error) {
    return {
      isValid: false,
      errors: error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      })),
      value: null
    };
  }

  return {
    isValid: true,
    errors: [],
    value
  };
};

/**
 * Sanitize string input
 * @param {string} input - Input string
 * @returns {string} Sanitized string
 */
const sanitizeString = (input) => {
  if (typeof input !== 'string') return input;
  return input.trim().replace(/[<>]/g, '');
};

/**
 * Check if email format is valid
 * @param {string} email - Email to validate
 * @returns {boolean} Is valid email
 */
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Check if ISBN format is valid
 * @param {string} isbn - ISBN to validate
 * @returns {boolean} Is valid ISBN
 */
const isValidISBN = (isbn) => {
  if (!isbn) return true; // ISBN is optional
  const isbnRegex = /^(?:ISBN(?:-1[03])?:? )?(?=[0-9X]{10}$|(?=(?:[0-9]+[- ]){3})[- 0-9X]{13}$|97[89][0-9]{10}$|(?=(?:[0-9]+[- ]){4})[- 0-9]{17}$)(?:97[89][- ]?)?[0-9]{1,5}[- ]?[0-9]+[- ]?[0-9]+[- ]?[0-9X]$/;
  return isbnRegex.test(isbn);
};

module.exports = {
  bookSchema,
  signupSchema,
  loginSchema,
  bulkBooksSchema,
  objectIdSchema,
  validateData,
  sanitizeString,
  isValidEmail,
  isValidISBN
};
