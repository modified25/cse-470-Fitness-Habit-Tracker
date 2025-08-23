const mongoose = require('mongoose');

const habitSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
  },
  title: {
    type: String,
    required: [true, 'Habit title is required'],
    trim: true,
    minlength: [1, 'Title cannot be empty'],
  },
  category: {
    type: String,
    enum: ['workout', 'nutrition', 'sleep'],
    required: [true, 'Habit category is required'],
    lowercase: true,
  },
  frequency: {
    type: String,
    enum: ['daily', 'weekly', 'monthly'],
    required: [true, 'Frequency is required'],
    lowercase: true,
  },
  timesPerFrequency: {
    type: Number,
    required: [true, 'Times per frequency is required'],
    min: [1, 'Must be at least once per frequency'],
  },
  daysOfWeek: {
    type: [String],
    validate: {
      validator: function (v) {
        // Only validate days if frequency is weekly
        if (this.frequency === 'weekly') {
          const validDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
          return v.every(day => validDays.includes(day));
        }
        return true;
      },
      message: 'Invalid day(s) in daysOfWeek',
    },
    default: [],
  },
}, { timestamps: true });

module.exports = mongoose.model('Habit', habitSchema);
