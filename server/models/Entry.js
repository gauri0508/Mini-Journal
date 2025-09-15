// models/Entry.js
const mongoose = require('mongoose');

const entrySchema = new mongoose.Schema({
  date: { type: Date, required: true, index: true },
  content: { type: String, required: true }
}, {
  timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' }
});

// Normalize date to UTC midnight before validation so "one entry per calendar day" works
entrySchema.pre('validate', function(next) {
  if (this.date) {
    const d = new Date(this.date);
    d.setUTCHours(0,0,0,0);
    this.date = d;
  }
  next();
});

// Unique: one entry per date (single-user mode). Later, when you add users, make index { userId:1, date:1 } unique.
entrySchema.index({ date: 1 }, { unique: true });

module.exports = mongoose.model('Entry', entrySchema);
