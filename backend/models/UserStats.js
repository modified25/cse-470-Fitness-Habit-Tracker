const mongoose = require('mongoose');

const userStatsSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  // Login tracking
  totalLoginDays: {
    type: Number,
    default: 0
  },
  currentStreak: {
    type: Number,
    default: 0
  },
  longestStreak: {
    type: Number,
    default: 0
  },
  missedDays: {
    type: Number,
    default: 0
  },
  lastLoginDate: {
    type: Date,
    default: null
  },
  streakStartDate: {
    type: Date,
    default: null
  },
  // Daily login records for detailed tracking
  loginHistory: [{
    date: {
      type: Date,
      required: true
    },
    isConsecutive: {
      type: Boolean,
      default: true
    }
  }]
}, {
  timestamps: true
});

// Index for efficient queries
userStatsSchema.index({ userId: 1 });
userStatsSchema.index({ lastLoginDate: 1 });

// Method to check if user logged in today
userStatsSchema.methods.hasLoggedInToday = function() {
  if (!this.lastLoginDate) return false;
  
  const today = new Date();
  const lastLogin = new Date(this.lastLoginDate);
  
  return (
    today.getFullYear() === lastLogin.getFullYear() &&
    today.getMonth() === lastLogin.getMonth() &&
    today.getDate() === lastLogin.getDate()
  );
};

// Method to update login streak
userStatsSchema.methods.updateLoginStreak = function() {
  const today = new Date();
  today.setHours(0, 0, 0, 0); // Normalize to start of day
  
  // If already logged in today, don't update
  if (this.hasLoggedInToday()) {
    return this;
  }
  
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  let isConsecutive = false;
  
  if (!this.lastLoginDate) {
    // First login ever
    this.currentStreak = 1;
    this.totalLoginDays = 1;
    this.longestStreak = 1;
    this.streakStartDate = today;
    isConsecutive = true;
  } else {
    const lastLogin = new Date(this.lastLoginDate);
    lastLogin.setHours(0, 0, 0, 0);
    
    const daysDiff = Math.floor((today - lastLogin) / (1000 * 60 * 60 * 24));
    
    if (daysDiff === 1) {
      // Consecutive day
      this.currentStreak += 1;
      this.totalLoginDays += 1;
      isConsecutive = true;
      
      // Update longest streak if current is longer
      if (this.currentStreak > this.longestStreak) {
        this.longestStreak = this.currentStreak;
      }
    } else if (daysDiff > 1) {
      // Missed days - streak broken
      this.missedDays += (daysDiff - 1);
      this.currentStreak = 1;
      this.totalLoginDays += 1;
      this.streakStartDate = today;
      isConsecutive = false;
    }
    // If daysDiff === 0, user already logged in today (shouldn't happen due to check above)
  }
  
  // Update last login date
  this.lastLoginDate = today;
  
  // Add to login history (keep last 365 days only)
  this.loginHistory.push({
    date: today,
    isConsecutive: isConsecutive
  });
  
  // Keep only last 365 days of history
  if (this.loginHistory.length > 365) {
    this.loginHistory = this.loginHistory.slice(-365);
  }
  
  return this;
};

// Static method to get or create user stats
userStatsSchema.statics.getOrCreate = async function(userId) {
  let stats = await this.findOne({ userId });
  
  if (!stats) {
    stats = new this({ userId });
    await stats.save();
  }
  
  return stats;
};

module.exports = mongoose.model('UserStats', userStatsSchema);
