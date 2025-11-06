#!/usr/bin/env node

/**
 * Database seeding script
 * Seeds the database with sample users and books for testing
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Book = require('../models/Book');

const sampleUsers = [
  {
    username: 'alice_reader',
    email: 'alice@example.com',
    password: 'password123'
  },
  {
    username: 'bob_bookworm',
    email: 'bob@example.com',
    password: 'password123'
  }
];

const sampleBooks = [
  {
    title: 'The Lord of the Rings',
    author: 'J.R.R. Tolkien',
    isbn: '9780544003415',
    genre: 'Fantasy',
    publishedYear: 1954,
    description: 'Epic high-fantasy novel',
    price: 25.99,
    stock: 12
  },
  {
    title: 'Dune',
    author: 'Frank Herbert',
    isbn: '9780441172719',
    genre: 'Science Fiction',
    publishedYear: 1965,
    description: 'Science fiction masterpiece',
    price: 18.99,
    stock: 8
  },
  {
    title: 'The Hitchhiker\'s Guide to the Galaxy',
    author: 'Douglas Adams',
    isbn: '9780345391803',
    genre: 'Science Fiction Comedy',
    publishedYear: 1979,
    description: 'Comedic science fiction series',
    price: 14.99,
    stock: 15
  },
  {
    title: 'Foundation',
    author: 'Isaac Asimov',
    isbn: '9780553293357',
    genre: 'Science Fiction',
    publishedYear: 1951,
    description: 'Classic science fiction saga',
    price: 16.99,
    stock: 10
  },
  {
    title: 'Neuromancer',
    author: 'William Gibson',
    isbn: '9780441569595',
    genre: 'Cyberpunk',
    publishedYear: 1984,
    description: 'Cyberpunk masterpiece',
    price: 15.99,
    stock: 6
  }
];

async function connectToDatabase() {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ Connected to MongoDB');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
}

async function clearDatabase() {
  try {
    await User.deleteMany({});
    await Book.deleteMany({});
    console.log('🧹 Cleared existing data');
  } catch (error) {
    console.error('❌ Error clearing database:', error);
    throw error;
  }
}

async function seedUsers() {
  try {
    console.log('👥 Seeding users...');
    const createdUsers = [];
    
    for (const userData of sampleUsers) {
      const user = new User(userData);
      await user.save();
      createdUsers.push(user);
      console.log(`   Created user: ${user.username}`);
    }
    
    return createdUsers;
  } catch (error) {
    console.error('❌ Error seeding users:', error);
    throw error;
  }
}

async function seedBooks(users) {
  try {
    console.log('📚 Seeding books...');
    
    for (let i = 0; i < users.length; i++) {
      const user = users[i];
      // Distribute books among users
      const userBooks = sampleBooks.slice(i * 2, (i + 1) * 2 + 1);
      
      for (const bookData of userBooks) {
        const book = new Book({
          ...bookData,
          userId: user._id
        });
        await book.save();
        console.log(`   Created book "${book.title}" for user ${user.username}`);
      }
    }
    
    console.log('✅ Books seeded successfully');
  } catch (error) {
    console.error('❌ Error seeding books:', error);
    throw error;
  }
}

async function displaySeededData() {
  try {
    const userCount = await User.countDocuments();
    const bookCount = await Book.countDocuments();
    
    console.log('\n📊 Seeding Summary:');
    console.log(`   Users created: ${userCount}`);
    console.log(`   Books created: ${bookCount}`);
    
    console.log('\n👥 Seeded Users:');
    const users = await User.find({}).select('username email');
    users.forEach(user => {
      console.log(`   - ${user.username} (${user.email})`);
    });
    
    console.log('\n📚 Seeded Books by User:');
    for (const user of users) {
      const userBooks = await Book.find({ userId: user._id }).select('title author');
      console.log(`   ${user.username}:`);
      userBooks.forEach(book => {
        console.log(`     - "${book.title}" by ${book.author}`);
      });
    }
    
  } catch (error) {
    console.error('❌ Error displaying seeded data:', error);
  }
}

async function seedDatabase() {
  console.log('🌱 Starting database seeding...');
  console.log('================================');
  
  try {
    await connectToDatabase();
    await clearDatabase();
    const users = await seedUsers();
    await seedBooks(users);
    await displaySeededData();
    
    console.log('\n🎉 Database seeding completed successfully!');
    console.log('\n💡 You can now test the API with these credentials:');
    console.log('   Email: alice@example.com, Password: password123');
    console.log('   Email: bob@example.com, Password: password123');
    
  } catch (error) {
    console.error('\n💥 Seeding failed:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\n👋 Database connection closed');
  }
}

// Run seeding if this script is executed directly
if (require.main === module) {
  seedDatabase().catch(console.error);
}

module.exports = {
  seedDatabase,
  clearDatabase,
  seedUsers,
  seedBooks
};
