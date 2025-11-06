# Books Management API with Redis Caching and Cron Jobs

A comprehensive Books Management API built with Node.js, Express, MongoDB, and Redis, featuring user authentication, CRUD operations, intelligent caching, and bulk book processing via cron jobs.

## 🚀 Features

- **User Authentication**: Secure JWT-based authentication with signup/login
- **Book CRUD Operations**: Complete Create, Read, Update, Delete operations for books
- **Redis Caching**: Intelligent caching system with automatic cache invalidation
- **Bulk Processing**: Queue-based bulk book insertion with cron job processing
- **User Isolation**: Complete data separation between users
- **Security**: Helmet, CORS, rate limiting, and input validation
- **Error Handling**: Comprehensive error handling and logging

## 📋 Requirements

- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- Redis (v6 or higher)

## 🛠️ Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Redis_Caching
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Copy the `.env` file and update the values as needed:
   ```bash
   # The .env file is already created with default values
   # Update MongoDB and Redis connection strings if needed
   ```

4. **Start MongoDB and Redis services**
   ```bash
   # MongoDB (if using local installation)
   brew services start mongodb/brew/mongodb-community
   
   # Redis (if using local installation)
   brew services start redis
   ```

5. **Start the application**
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

## 📚 API Endpoints

### Authentication

#### POST /api/auth/signup
Register a new user.

**Request Body:**
```json
{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "message": "User created successfully",
  "user": {
    "_id": "...",
    "username": "john_doe",
    "email": "john@example.com"
  },
  "token": "jwt_token_here"
}
```

#### POST /api/auth/login
Authenticate user and get token.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

### Books (Requires Authentication)

All book endpoints require the `Authorization: Bearer <token>` header.

#### GET /api/books
Get all books for the authenticated user (cached in Redis).

**Response:**
```json
{
  "books": [...],
  "source": "cache" // or "database"
}
```

#### POST /api/books
Add a new book.

**Request Body:**
```json
{
  "title": "The Great Gatsby",
  "author": "F. Scott Fitzgerald",
  "isbn": "9780743273565",
  "genre": "Fiction",
  "publishedYear": 1925,
  "description": "A classic American novel",
  "price": 12.99,
  "stock": 10
}
```

#### PUT /api/books/:id
Update a book by ID.

#### DELETE /api/books/:id
Delete a book by ID.

#### POST /api/books/bulk
Queue books for bulk insertion.

**Request Body:**
```json
[
  {
    "title": "Book 1",
    "author": "Author 1"
  },
  {
    "title": "Book 2",
    "author": "Author 2"
  }
]
```

**Response:**
```json
{
  "message": "Books will be added later",
  "queuedBooks": 2,
  "estimatedProcessingTime": "2 minutes"
}
```

#### GET /api/books/bulk/status
Check the status of bulk book processing.

### Health Check

#### GET /health
Check the health status of the application and its dependencies.

## 🔧 Redis Caching Strategy

### Cache Keys
- **User Books**: `books:user:{userId}` - Caches all books for a specific user
- **Bulk Books**: `bulk_books:user:{userId}` - Queues bulk books for processing

### Cache Invalidation
The cache is automatically invalidated when:
- A new book is added (POST /api/books)
- A book is updated (PUT /api/books/:id)
- A book is deleted (DELETE /api/books/:id)
- Bulk books are processed by the cron job

### Cache TTL
- Default cache TTL: 3600 seconds (1 hour)
- Configurable via `CACHE_TTL` environment variable

## ⏰ Cron Job Implementation

### Bulk Processing Flow
1. User submits bulk books via `POST /api/books/bulk`
2. Books are stored in Redis with user-specific keys
3. Cron job runs every 2 minutes (configurable)
4. Job processes all pending bulk books for all users
5. Successfully processed books are removed from Redis
6. User's book cache is invalidated after processing

### Cron Job Features
- Runs every 2 minutes by default
- Processes multiple users' bulk books in a single run
- Handles partial failures gracefully
- Automatic cache invalidation after processing
- Comprehensive logging

## 🧪 Testing the Application

### 1. Start the Services
```bash
# Start the application
npm run dev
```

### 2. Test Authentication
```bash
# Register a new user
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123"
  }'

# Login to get token
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

### 3. Test Book Operations
```bash
# Get books (should be empty initially)
curl -X GET http://localhost:3000/api/books \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"

# Add a single book
curl -X POST http://localhost:3000/api/books \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Book",
    "author": "Test Author"
  }'
```

### 4. Test Bulk Book Processing
```bash
# Queue bulk books
curl -X POST http://localhost:3000/api/books/bulk \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '[
    {"title": "Bulk Book 1", "author": "Author 1"},
    {"title": "Bulk Book 2", "author": "Author 2"},
    {"title": "Bulk Book 3", "author": "Author 3"}
  ]'

# Check bulk processing status
curl -X GET http://localhost:3000/api/books/bulk/status \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"

# Wait 2+ minutes and check books again
curl -X GET http://localhost:3000/api/books \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### 5. Verify Redis Caching
```bash
# First request - from database
curl -X GET http://localhost:3000/api/books \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
# Response will have "source": "database"

# Second request - from cache
curl -X GET http://localhost:3000/api/books \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
# Response will have "source": "cache"
```

## 🐳 Docker Support (Optional)

You can run MongoDB and Redis using Docker:

```bash
# Start MongoDB
docker run -d --name mongodb -p 27017:27017 mongo:latest

# Start Redis
docker run -d --name redis -p 6379:6379 redis:latest
```

## 📊 Monitoring and Logs

The application provides comprehensive logging for:
- Authentication attempts
- Cache hits/misses
- Bulk processing operations
- Error handling
- Cron job execution

Monitor the console output to see real-time activity.

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Input validation with Joi
- Rate limiting
- CORS protection
- Helmet security headers
- User data isolation

## 🚀 Performance Features

- Redis caching for fast book retrieval
- Bulk database operations
- Efficient MongoDB indexing
- Connection pooling
- Graceful shutdown handling

## 📁 Project Structure

```
Redis_Caching/
├── config/
│   └── redis.js           # Redis client configuration
├── middleware/
│   └── auth.js            # Authentication middleware
├── models/
│   ├── User.js            # User model
│   └── Book.js            # Book model
├── routes/
│   ├── auth.js            # Authentication routes
│   └── books.js           # Book CRUD and bulk routes
├── services/
│   └── cronService.js     # Cron job implementation
├── .env                   # Environment variables
├── .gitignore            # Git ignore rules
├── package.json          # Dependencies and scripts
├── server.js             # Main application file
└── README.md             # This file
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Write tests if applicable
5. Submit a pull request

## 📝 License

This project is licensed under the ISC License.
