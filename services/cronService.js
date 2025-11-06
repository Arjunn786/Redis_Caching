const cron = require('node-cron');
const redisClient = require('../config/redis');
const Book = require('../models/Book');

/**
 * Process bulk books for a specific user
 */
async function processBulkBooksForUser(userId, books) {
  try {
    console.log(`Processing ${books.length} books for user ${userId}`);

    // Prepare books for insertion
    const booksToInsert = books.map(book => ({
      ...book,
      userId,
      createdAt: new Date(),
      updatedAt: new Date()
    }));

    // Insert books in bulk
    const insertedBooks = await Book.insertMany(booksToInsert, {
      ordered: false, // Continue inserting even if some fail
      rawResult: true
    });

    console.log(`Successfully inserted ${insertedBooks.insertedCount} books for user ${userId}`);

    // Invalidate user's book cache
    try {
      await redisClient.del(`books:user:${userId}`);
      console.log(`Cache invalidated for user ${userId} after bulk insertion`);
    } catch (cacheError) {
      console.warn('Cache invalidation error:', cacheError);
    }

    return {
      success: true,
      insertedCount: insertedBooks.insertedCount,
      errors: []
    };

  } catch (error) {
    console.error(`Error processing bulk books for user ${userId}:`, error);

    let insertedCount = 0;
    let errors = [];

    if (error.writeErrors) {
      // Some books were inserted, some failed
      insertedCount = error.result.insertedCount || 0;
      errors = error.writeErrors.map(err => ({
        index: err.index,
        message: err.errmsg
      }));
    } else {
      // Complete failure
      errors = [{ message: error.message }];
    }

    // Still invalidate cache if some books were inserted
    if (insertedCount > 0) {
      try {
        await redisClient.del(`books:user:${userId}`);
        console.log(`Cache invalidated for user ${userId} after partial bulk insertion`);
      } catch (cacheError) {
        console.warn('Cache invalidation error:', cacheError);
      }
    }

    return {
      success: insertedCount > 0,
      insertedCount,
      errors
    };
  }
}

/**
 * Main bulk processing function
 */
async function processBulkBooks() {
  try {
    console.log('Starting bulk book processing...');

    // Get all bulk book keys
    const bulkKeys = await redisClient.keys('bulk_books:user:*');
    
    if (bulkKeys.length === 0) {
      console.log('No bulk books to process');
      return;
    }

    console.log(`Found ${bulkKeys.length} bulk book queues to process`);

    // Process each user's bulk books
    for (const key of bulkKeys) {
      try {
        // Extract userId from key (bulk_books:user:userId)
        const userId = key.split(':')[2];
        
        // Get the books data
        const booksData = await redisClient.get(key);
        if (!booksData) {
          console.log(`No data found for key ${key}, skipping...`);
          continue;
        }

        const books = JSON.parse(booksData);
        
        // Process the books
        const result = await processBulkBooksForUser(userId, books);
        
        if (result.success) {
          // Remove the processed data from Redis
          await redisClient.del(key);
          console.log(`Removed processed bulk books key: ${key}`);
        } else {
          console.error(`Failed to process bulk books for user ${userId}:`, result.errors);
          // Keep the data in Redis for retry, but you might want to implement
          // a retry counter or move to a failed queue
        }

        // Log processing summary
        console.log(`User ${userId}: Inserted ${result.insertedCount} books, ${result.errors.length} errors`);

      } catch (keyError) {
        console.error(`Error processing key ${key}:`, keyError);
        // Continue with next key
      }
    }

    console.log('Bulk book processing completed');

  } catch (error) {
    console.error('Error in bulk book processing:', error);
  }
}

/**
 * Start the cron job for bulk book processing
 */
function startCronJob() {
  // Run every 2 minutes as specified in requirements
  const cronExpression = process.env.BULK_PROCESSING_INTERVAL || '*/2 * * * *';
  
  console.log(`Starting bulk book processing cron job with schedule: ${cronExpression}`);

  cron.schedule(cronExpression, async () => {
    console.log(`[${new Date().toISOString()}] Running bulk book processing cron job`);
    await processBulkBooks();
  }, {
    scheduled: true,
    timezone: "UTC"
  });

  console.log('Bulk book processing cron job started successfully');
}

/**
 * Process bulk books immediately (for testing)
 */
async function processBulkBooksNow() {
  console.log('Processing bulk books immediately...');
  await processBulkBooks();
}

module.exports = {
  startCronJob,
  processBulkBooksNow,
  processBulkBooks
};
