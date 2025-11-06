# Testing Instructions for Books Management API

This document provides step-by-step instructions for testing all features of the Books Management API, including Redis caching and cron job functionality.

## 🚀 Quick Start

1. **Setup the project:**
   ```bash
   ./setup.sh
   ```

2. **Start the development server:**
   ```bash
   npm run dev
   ```

3. **Run automated tests:**
   ```bash
   npm test
   ```

## 📋 Manual Testing Steps

### Step 1: Health Check

Verify that all services are running properly:

```bash
curl http://localhost:3000/health
```

Expected response:
```json
{
  "status": "OK",
  "timestamp": "2024-11-06T...",
  "services": {
    "mongodb": "connected",
    "redis": "connected"
  }
}
```

### Step 2: User Authentication

#### Register a new user:
```bash
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123"
  }'
```

Save the returned token for subsequent requests.

#### Login with existing user:
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

### Step 3: Book CRUD Operations

Replace `YOUR_TOKEN_HERE` with the JWT token from authentication.

#### Get all books (empty initially):
```bash
curl -X GET http://localhost:3000/api/books \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

Expected response:
```json
{
  "books": [],
  "source": "database"
}
```

#### Add a single book:
```bash
curl -X POST http://localhost:3000/api/books \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "The Great Gatsby",
    "author": "F. Scott Fitzgerald",
    "isbn": "9780743273565",
    "genre": "Fiction",
    "publishedYear": 1925,
    "description": "A classic American novel",
    "price": 12.99,
    "stock": 10
  }'
```

#### Get books again (cache miss):
```bash
curl -X GET http://localhost:3000/api/books \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

Response should have `"source": "database"`.

#### Get books again immediately (cache hit):
```bash
curl -X GET http://localhost:3000/api/books \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

Response should have `"source": "cache"`.

#### Update a book:
```bash
curl -X PUT http://localhost:3000/api/books/BOOK_ID_HERE \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "The Great Gatsby - Updated",
    "price": 15.99,
    "stock": 15
  }'
```

#### Delete a book:
```bash
curl -X DELETE http://localhost:3000/api/books/BOOK_ID_HERE \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

### Step 4: Bulk Book Processing

#### Queue bulk books:
```bash
curl -X POST http://localhost:3000/api/books/bulk \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '[
    {
      "title": "1984",
      "author": "George Orwell",
      "genre": "Dystopian Fiction",
      "publishedYear": 1949
    },
    {
      "title": "To Kill a Mockingbird",
      "author": "Harper Lee",
      "genre": "Fiction",
      "publishedYear": 1960
    },
    {
      "title": "Pride and Prejudice",
      "author": "Jane Austen",
      "genre": "Romance",
      "publishedYear": 1813
    }
  ]'
```

Expected response:
```json
{
  "message": "Books will be added later",
  "queuedBooks": 3,
  "estimatedProcessingTime": "2 minutes"
}
```

#### Check bulk processing status:
```bash
curl -X GET http://localhost:3000/api/books/bulk/status \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

Initially shows:
```json
{
  "status": "pending",
  "queuedBooks": 3,
  "queuedAt": "2024-11-06T...",
  "message": "Books are queued for processing"
}
```

#### Wait for cron job processing:
The cron job runs every 2 minutes. Wait and check the status again:

```bash
curl -X GET http://localhost:3000/api/books/bulk/status \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

After processing:
```json
{
  "status": "completed",
  "message": "No pending bulk books found"
}
```

#### Verify bulk books were added:
```bash
curl -X GET http://localhost:3000/api/books \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

You should see all the bulk books in the response.

## 🧪 Testing Redis Caching

### Cache Invalidation Testing

1. **Get books** (cache miss) → `"source": "database"`
2. **Get books** again immediately (cache hit) → `"source": "cache"`
3. **Add a new book** (invalidates cache)
4. **Get books** (cache miss after invalidation) → `"source": "database"`
5. **Get books** again (cache hit) → `"source": "cache"`

### Cache TTL Testing

The cache has a default TTL of 1 hour. You can:

1. Get books (cache miss)
2. Get books (cache hit)
3. Wait for cache to expire (or manually delete from Redis)
4. Get books (cache miss again)

## 🔧 Redis Inspection

If you're using Docker, you can inspect Redis directly:

### Using Redis CLI:
```bash
docker exec -it books_api_redis redis-cli
```

Then run Redis commands:
```redis
# List all keys
KEYS *

# Get user books cache
GET "books:user:USER_ID_HERE"

# Get bulk books queue
GET "bulk_books:user:USER_ID_HERE"

# Check TTL
TTL "books:user:USER_ID_HERE"
```

### Using Redis Commander (GUI):
Visit http://localhost:8081 to see Redis data graphically.

## 📊 MongoDB Inspection

Using Mongo Express (GUI):
Visit http://localhost:8082 to see MongoDB data.

## 🚨 Troubleshooting

### Common Issues

1. **"Redis connection error"**
   - Ensure Redis is running: `docker-compose up -d redis`
   - Check Redis connection: `redis-cli ping`

2. **"MongoDB connection error"**
   - Ensure MongoDB is running: `docker-compose up -d mongodb`
   - Check connection: `mongosh mongodb://admin:password123@localhost:27017/`

3. **"Invalid token"**
   - Ensure you're using the correct JWT token
   - Check token hasn't expired (24h default)

4. **"Bulk books not processing"**
   - Check server logs for cron job activity
   - Verify books are queued in Redis
   - Ensure 2+ minutes have passed

### Debug Commands

1. **Check Docker services:**
   ```bash
   docker-compose ps
   ```

2. **View server logs:**
   ```bash
   npm run dev
   # Watch console output for cron job activity
   ```

3. **Check Redis connection:**
   ```bash
   redis-cli ping
   ```

4. **Check MongoDB connection:**
   ```bash
   mongosh --eval "db.runCommand('ping')"
   ```

## 📈 Performance Testing

### Load Testing with curl

Test multiple concurrent requests:

```bash
# Terminal 1
for i in {1..10}; do
  curl -X GET http://localhost:3000/api/books \
    -H "Authorization: Bearer YOUR_TOKEN_HERE" &
done
wait

# Terminal 2 (simultaneously)
for i in {1..10}; do
  curl -X GET http://localhost:3000/api/books \
    -H "Authorization: Bearer YOUR_TOKEN_HERE" &
done
wait
```

Observe which requests hit cache vs database.

### Bulk Processing Scale Test

Test with larger bulk inserts:

```bash
# Create a JSON file with 50+ books
curl -X POST http://localhost:3000/api/books/bulk \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d @large-books-list.json
```

## ✅ Test Checklist

- [ ] Health check returns OK
- [ ] User signup works
- [ ] User login works
- [ ] Get books (empty) from database
- [ ] Add single book
- [ ] Get books shows cache miss then cache hit
- [ ] Update book invalidates cache
- [ ] Delete book invalidates cache
- [ ] Bulk books queuing works
- [ ] Bulk status shows pending
- [ ] Cron job processes bulk books (wait 2+ minutes)
- [ ] Bulk status shows completed
- [ ] Final book count includes bulk books
- [ ] Redis keys are user-scoped
- [ ] Multiple users have isolated data

## 🎯 Success Criteria

✅ **Authentication**: Secure JWT-based auth with proper validation  
✅ **CRUD Operations**: All book operations work correctly  
✅ **Redis Caching**: Cache hits/misses work as expected  
✅ **Cache Invalidation**: Cache clears on data changes  
✅ **Bulk Processing**: Queue → Cron → Database flow works  
✅ **User Isolation**: Each user's data is completely separate  
✅ **Error Handling**: Proper error responses and logging  
✅ **Performance**: Fast cache responses, efficient bulk processing
