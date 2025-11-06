/**
 * Utility functions for Redis operations
 */

/**
 * Generate Redis key for user's books cache
 * @param {string} userId - User ID
 * @returns {string} Redis key
 */
const getUserBooksKey = (userId) => `books:user:${userId}`;

/**
 * Generate Redis key for user's bulk books queue
 * @param {string} userId - User ID
 * @returns {string} Redis key
 */
const getBulkBooksKey = (userId) => `bulk_books:user:${userId}`;

/**
 * Generate Redis pattern for all bulk books
 * @returns {string} Redis pattern
 */
const getAllBulkBooksPattern = () => 'bulk_books:user:*';

/**
 * Generate Redis key for user session (if using Redis sessions)
 * @param {string} sessionId - Session ID
 * @returns {string} Redis key
 */
const getSessionKey = (sessionId) => `session:${sessionId}`;

/**
 * Generate Redis key for rate limiting
 * @param {string} identifier - IP address or user ID
 * @returns {string} Redis key
 */
const getRateLimitKey = (identifier) => `rate_limit:${identifier}`;

/**
 * Parse user ID from bulk books Redis key
 * @param {string} key - Redis key (bulk_books:user:userId)
 * @returns {string} User ID
 */
const parseUserIdFromBulkKey = (key) => {
  const parts = key.split(':');
  return parts.length >= 3 ? parts[2] : null;
};

/**
 * Create a standardized cache key with optional prefix and suffix
 * @param {string} type - Type of cache (books, user, session, etc.)
 * @param {string} identifier - Unique identifier
 * @param {string} suffix - Optional suffix
 * @returns {string} Redis key
 */
const createCacheKey = (type, identifier, suffix = '') => {
  const key = `${type}:${identifier}`;
  return suffix ? `${key}:${suffix}` : key;
};

module.exports = {
  getUserBooksKey,
  getBulkBooksKey,
  getAllBulkBooksPattern,
  getSessionKey,
  getRateLimitKey,
  parseUserIdFromBulkKey,
  createCacheKey
};
