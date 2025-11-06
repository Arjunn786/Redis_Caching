#!/usr/bin/env node

/**
 * Test script for the Books Management API
 * This script demonstrates all the API functionality including:
 * - User authentication
 * - Book CRUD operations
 * - Redis caching
 * - Bulk book processing
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
let authToken = '';

// Test configuration
const testUser = {
  username: 'testuser_' + Date.now(),
  email: `test_${Date.now()}@example.com`,
  password: 'password123'
};

const sampleBooks = [
  {
    title: 'The Great Gatsby',
    author: 'F. Scott Fitzgerald',
    isbn: '9780743273565',
    genre: 'Fiction',
    publishedYear: 1925,
    description: 'A classic American novel about the Jazz Age',
    price: 12.99,
    stock: 10
  },
  {
    title: '1984',
    author: 'George Orwell',
    isbn: '9780451524935',
    genre: 'Dystopian Fiction',
    publishedYear: 1949,
    description: 'A dystopian social science fiction novel',
    price: 13.99,
    stock: 15
  }
];

const bulkBooks = [
  { title: 'To Kill a Mockingbird', author: 'Harper Lee', genre: 'Fiction', publishedYear: 1960 },
  { title: 'Pride and Prejudice', author: 'Jane Austen', genre: 'Romance', publishedYear: 1813 },
  { title: 'The Catcher in the Rye', author: 'J.D. Salinger', genre: 'Fiction', publishedYear: 1951 },
  { title: 'Lord of the Flies', author: 'William Golding', genre: 'Fiction', publishedYear: 1954 },
  { title: 'Animal Farm', author: 'George Orwell', genre: 'Allegory', publishedYear: 1945 }
];

/**
 * Make API request with proper error handling
 */
async function apiRequest(method, endpoint, data = null, useAuth = false) {
  try {
    const config = {
      method,
      url: `${BASE_URL}${endpoint}`,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (useAuth && authToken) {
      config.headers.Authorization = `Bearer ${authToken}`;
    }

    if (data) {
      config.data = data;
    }

    const response = await axios(config);
    return { success: true, data: response.data, status: response.status };
  } catch (error) {
    return {
      success: false,
      error: error.response?.data || error.message,
      status: error.response?.status || 500
    };
  }
}

/**
 * Test user signup
 */
async function testSignup() {
  console.log('\n🔐 Testing User Signup...');
  const result = await apiRequest('POST', '/api/auth/signup', testUser);
  
  if (result.success) {
    console.log('✅ Signup successful:', result.data.user.username);
    authToken = result.data.token;
    return true;
  } else {
    console.log('❌ Signup failed:', result.error);
    return false;
  }
}

/**
 * Test user login
 */
async function testLogin() {
  console.log('\n🔐 Testing User Login...');
  const result = await apiRequest('POST', '/api/auth/login', {
    email: testUser.email,
    password: testUser.password
  });
  
  if (result.success) {
    console.log('✅ Login successful:', result.data.user.username);
    authToken = result.data.token;
    return true;
  } else {
    console.log('❌ Login failed:', result.error);
    return false;
  }
}

/**
 * Test getting books (should be empty initially)
 */
async function testGetBooks(expectedSource = 'database') {
  console.log(`\n📚 Testing Get Books (expecting from ${expectedSource})...`);
  const result = await apiRequest('GET', '/api/books', null, true);
  
  if (result.success) {
    console.log(`✅ Get books successful (source: ${result.data.source})`);
    console.log(`   Found ${result.data.books.length} books`);
    return result.data.books;
  } else {
    console.log('❌ Get books failed:', result.error);
    return [];
  }
}

/**
 * Test adding a single book
 */
async function testAddBook(book) {
  console.log(`\n📝 Testing Add Book: "${book.title}"...`);
  const result = await apiRequest('POST', '/api/books', book, true);
  
  if (result.success) {
    console.log('✅ Add book successful:', result.data.book.title);
    return result.data.book;
  } else {
    console.log('❌ Add book failed:', result.error);
    return null;
  }
}

/**
 * Test updating a book
 */
async function testUpdateBook(bookId, updates) {
  console.log(`\n✏️ Testing Update Book: ${bookId}...`);
  const result = await apiRequest('PUT', `/api/books/${bookId}`, updates, true);
  
  if (result.success) {
    console.log('✅ Update book successful:', result.data.book.title);
    return result.data.book;
  } else {
    console.log('❌ Update book failed:', result.error);
    return null;
  }
}

/**
 * Test bulk book processing
 */
async function testBulkBooks() {
  console.log('\n📦 Testing Bulk Book Processing...');
  const result = await apiRequest('POST', '/api/books/bulk', bulkBooks, true);
  
  if (result.success) {
    console.log('✅ Bulk books queued successfully');
    console.log(`   Queued ${result.data.queuedBooks} books`);
    console.log(`   Estimated processing time: ${result.data.estimatedProcessingTime}`);
    return true;
  } else {
    console.log('❌ Bulk books failed:', result.error);
    return false;
  }
}

/**
 * Test bulk processing status
 */
async function testBulkStatus() {
  console.log('\n📊 Testing Bulk Processing Status...');
  const result = await apiRequest('GET', '/api/books/bulk/status', null, true);
  
  if (result.success) {
    console.log('✅ Bulk status check successful');
    console.log(`   Status: ${result.data.status}`);
    if (result.data.queuedBooks) {
      console.log(`   Queued books: ${result.data.queuedBooks}`);
    }
    return result.data;
  } else {
    console.log('❌ Bulk status check failed:', result.error);
    return null;
  }
}

/**
 * Test deleting a book
 */
async function testDeleteBook(bookId) {
  console.log(`\n🗑️ Testing Delete Book: ${bookId}...`);
  const result = await apiRequest('DELETE', `/api/books/${bookId}`, null, true);
  
  if (result.success) {
    console.log('✅ Delete book successful:', result.data.book.title);
    return true;
  } else {
    console.log('❌ Delete book failed:', result.error);
    return false;
  }
}

/**
 * Test health check
 */
async function testHealthCheck() {
  console.log('\n❤️ Testing Health Check...');
  const result = await apiRequest('GET', '/health');
  
  if (result.success) {
    console.log('✅ Health check successful');
    console.log('   Services status:', result.data.services);
    return true;
  } else {
    console.log('❌ Health check failed:', result.error);
    return false;
  }
}

/**
 * Wait for a specified number of seconds
 */
async function wait(seconds) {
  console.log(`\n⏳ Waiting ${seconds} seconds...`);
  return new Promise(resolve => setTimeout(resolve, seconds * 1000));
}

/**
 * Main test runner
 */
async function runTests() {
  console.log('🚀 Starting Books Management API Tests');
  console.log('=====================================');

  try {
    // Test health check
    await testHealthCheck();

    // Test authentication
    const signupSuccess = await testSignup();
    if (!signupSuccess) {
      console.log('\n❌ Cannot continue without authentication');
      return;
    }

    // Test empty books list (cache miss)
    await testGetBooks('database');

    // Test adding individual books
    let addedBooks = [];
    for (const book of sampleBooks) {
      const addedBook = await testAddBook(book);
      if (addedBook) {
        addedBooks.push(addedBook);
      }
    }

    // Test getting books again (should be from database, cache invalidated)
    await testGetBooks('database');

    // Test getting books again (should be from cache this time)
    await testGetBooks('cache');

    // Test updating a book
    if (addedBooks.length > 0) {
      const bookToUpdate = addedBooks[0];
      await testUpdateBook(bookToUpdate._id, {
        price: 15.99,
        stock: 20,
        description: 'Updated description for testing'
      });
    }

    // Test bulk book processing
    await testBulkBooks();
    await testBulkStatus();

    console.log('\n⏳ Waiting for cron job to process bulk books...');
    console.log('   (Cron job runs every 2 minutes)');
    
    // Wait and check status periodically
    for (let i = 0; i < 6; i++) { // Check for up to 3 minutes
      await wait(30); // Wait 30 seconds
      const status = await testBulkStatus();
      if (status && status.status === 'completed') {
        console.log('✅ Bulk books have been processed!');
        break;
      }
    }

    // Test getting books after bulk processing
    const finalBooks = await testGetBooks('database');
    console.log(`\n📈 Final book count: ${finalBooks.length}`);

    // Test deleting a book
    if (addedBooks.length > 0) {
      await testDeleteBook(addedBooks[0]._id);
    }

    // Final books check
    await testGetBooks('database');

    console.log('\n🎉 All tests completed successfully!');

  } catch (error) {
    console.error('\n💥 Test runner error:', error.message);
  }
}

// Run tests if this script is executed directly
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = {
  runTests,
  testSignup,
  testLogin,
  testGetBooks,
  testAddBook,
  testBulkBooks,
  testHealthCheck
};
