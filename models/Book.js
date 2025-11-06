const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  author: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  isbn: {
    type: String,
    trim: true,
    unique: true,
    sparse: true, // Allow multiple null values
    match: [/^(?:ISBN(?:-1[03])?:? )?(?=[0-9X]{10}$|(?=(?:[0-9]+[- ]){3})[- 0-9X]{13}$|97[89][0-9]{10}$|(?=(?:[0-9]+[- ]){4})[- 0-9]{17}$)(?:97[89][- ]?)?[0-9]{1,5}[- ]?[0-9]+[- ]?[0-9]+[- ]?[0-9X]$/, 'Please enter a valid ISBN']
  },
  genre: {
    type: String,
    trim: true,
    maxlength: 50
  },
  publishedYear: {
    type: Number,
    min: 1000,
    max: new Date().getFullYear() + 10
  },
  description: {
    type: String,
    trim: true,
    maxlength: 1000
  },
  price: {
    type: Number,
    min: 0
  },
  stock: {
    type: Number,
    min: 0,
    default: 0
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

// Create compound index for user-specific queries
bookSchema.index({ userId: 1, title: 1 });
bookSchema.index({ userId: 1, author: 1 });
bookSchema.index({ userId: 1, genre: 1 });

// Ensure ISBN uniqueness per user (if provided)
bookSchema.index({ userId: 1, isbn: 1 }, { 
  unique: true, 
  sparse: true,
  partialFilterExpression: { isbn: { $exists: true } }
});

module.exports = mongoose.model('Book', bookSchema);
