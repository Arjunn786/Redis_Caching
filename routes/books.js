const express = require('express');
const Joi = require('joi');
const Book = require('../models/Book');
const redisClient = require('../config/redis');

const router = express.Router();

// Validation schemas
const bookSchema = Joi.object({
  title: Joi.string().trim().max(200).required(),
  author: Joi.string().trim().max(100).required(),
  isbn: Joi.string().trim().optional().allow(''),
  genre: Joi.string().trim().max(50).optional(),
  publishedYear: Joi.number().integer().min(1000).max(new Date().getFullYear() + 10).optional(),
  description: Joi.string().trim().max(1000).optional(),
  price: Joi.number().min(0).optional(),
  stock: Joi.number().integer().min(0).optional()
});

const bulkBooksSchema = Joi.array().items(bookSchema).min(1).max(100);

// Redis key generators
const getUserBooksKey = (userId) => `books:user:${userId}`;
const getBulkBooksKey = (userId) => `bulk_books:user:${userId}`;
const getAllBulkBooksPattern = () => 'bulk_books:user:*';

/**
 * GET /api/books
 * Get all books for the authenticated user with Redis caching
 */
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const cacheKey = getUserBooksKey(userId);

    // Try to get from Redis cache first
    try {
      const cachedBooks = await redisClient.get(cacheKey);
      if (cachedBooks) {
        console.log(`Cache hit for user ${userId}`);
        return res.json({
          books: JSON.parse(cachedBooks),
          source: 'cache'
        });
      }
    } catch (cacheError) {
      console.warn('Redis cache read error:', cacheError);
      // Continue to database if cache fails
    }

    // Get from database
    const books = await Book.find({ userId }).sort({ createdAt: -1 });

    // Cache the result in Redis
    try {
      await redisClient.setEx(
        cacheKey, 
        parseInt(process.env.CACHE_TTL) || 3600, 
        JSON.stringify(books)
      );
      console.log(`Cached books for user ${userId}`);
    } catch (cacheError) {
      console.warn('Redis cache write error:', cacheError);
      // Continue even if caching fails
    }

    res.json({
      books,
      source: 'database'
    });

  } catch (error) {
    console.error('Get books error:', error);
    res.status(500).json({
      error: 'Internal server error while fetching books'
    });
  }
});

/**
 * POST /api/books
 * Add a new book and invalidate cache
 */
router.post('/', async (req, res) => {
  try {
    const userId = req.user.id;

    // Validate input
    const { error, value } = bookSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.details.map(detail => detail.message)
      });
    }

    // Create new book
    const book = new Book({
      ...value,
      userId
    });

    await book.save();

    // Invalidate cache
    try {
      await redisClient.del(getUserBooksKey(userId));
      console.log(`Cache invalidated for user ${userId} after book creation`);
    } catch (cacheError) {
      console.warn('Redis cache invalidation error:', cacheError);
    }

    res.status(201).json({
      message: 'Book created successfully',
      book
    });

  } catch (error) {
    console.error('Create book error:', error);
    
    if (error.code === 11000) {
      return res.status(409).json({
        error: 'Book with this ISBN already exists'
      });
    }

    res.status(500).json({
      error: 'Internal server error while creating book'
    });
  }
});

/**
 * PUT /api/books/:id
 * Update a book by ID and invalidate cache
 */
router.put('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const bookId = req.params.id;

    // Validate input
    const { error, value } = bookSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.details.map(detail => detail.message)
      });
    }

    // Find and update book
    const book = await Book.findOneAndUpdate(
      { _id: bookId, userId },
      value,
      { new: true, runValidators: true }
    );

    if (!book) {
      return res.status(404).json({
        error: 'Book not found'
      });
    }

    // Invalidate cache
    try {
      await redisClient.del(getUserBooksKey(userId));
      console.log(`Cache invalidated for user ${userId} after book update`);
    } catch (cacheError) {
      console.warn('Redis cache invalidation error:', cacheError);
    }

    res.json({
      message: 'Book updated successfully',
      book
    });

  } catch (error) {
    console.error('Update book error:', error);
    
    if (error.code === 11000) {
      return res.status(409).json({
        error: 'Book with this ISBN already exists'
      });
    }

    res.status(500).json({
      error: 'Internal server error while updating book'
    });
  }
});

/**
 * DELETE /api/books/:id
 * Delete a book by ID and invalidate cache
 */
router.delete('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const bookId = req.params.id;

    // Find and delete book
    const book = await Book.findOneAndDelete({ _id: bookId, userId });

    if (!book) {
      return res.status(404).json({
        error: 'Book not found'
      });
    }

    // Invalidate cache
    try {
      await redisClient.del(getUserBooksKey(userId));
      console.log(`Cache invalidated for user ${userId} after book deletion`);
    } catch (cacheError) {
      console.warn('Redis cache invalidation error:', cacheError);
    }

    res.json({
      message: 'Book deleted successfully',
      book
    });

  } catch (error) {
    console.error('Delete book error:', error);
    res.status(500).json({
      error: 'Internal server error while deleting book'
    });
  }
});

/**
 * POST /api/books/bulk
 * Queue books for bulk insertion via Redis
 */
router.post('/bulk', async (req, res) => {
  try {
    const userId = req.user.id;

    // Validate input
    const { error, value } = bulkBooksSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        error: 'Validation error',
        details: error.details.map(detail => detail.message)
      });
    }

    const books = value;
    const bulkKey = getBulkBooksKey(userId);

    // Add userId to each book
    const booksWithUserId = books.map(book => ({
      ...book,
      userId,
      queuedAt: new Date().toISOString()
    }));

    try {
      // Store in Redis for processing by cron job
      await redisClient.setEx(
        bulkKey,
        24 * 60 * 60, // 24 hours TTL
        JSON.stringify(booksWithUserId)
      );

      console.log(`Queued ${books.length} books for user ${userId}`);

      res.json({
        message: 'Books will be added later',
        queuedBooks: books.length,
        estimatedProcessingTime: '2 minutes'
      });

    } catch (redisError) {
      console.error('Redis bulk queue error:', redisError);
      res.status(500).json({
        error: 'Failed to queue books for processing'
      });
    }

  } catch (error) {
    console.error('Bulk books error:', error);
    res.status(500).json({
      error: 'Internal server error while queuing bulk books'
    });
  }
});

/**
 * GET /api/books/bulk/status
 * Check the status of bulk book processing
 */
router.get('/bulk/status', async (req, res) => {
  try {
    const userId = req.user.id;
    const bulkKey = getBulkBooksKey(userId);

    try {
      const queuedBooks = await redisClient.get(bulkKey);
      
      if (queuedBooks) {
        const books = JSON.parse(queuedBooks);
        res.json({
          status: 'pending',
          queuedBooks: books.length,
          queuedAt: books[0]?.queuedAt,
          message: 'Books are queued for processing'
        });
      } else {
        res.json({
          status: 'completed',
          message: 'No pending bulk books found'
        });
      }

    } catch (redisError) {
      console.error('Redis bulk status error:', redisError);
      res.status(500).json({
        error: 'Failed to check bulk processing status'
      });
    }

  } catch (error) {
    console.error('Bulk status error:', error);
    res.status(500).json({
      error: 'Internal server error while checking bulk status'
    });
  }
});

module.exports = router;
