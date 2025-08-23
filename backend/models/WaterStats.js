const mongoose = require('mongoose');

// User's overall water intake statistics
const waterStatsSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  totalCompletedDays: {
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
  lastStreakUpdate: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Daily water intake records for historical tracking
const dailyWaterSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  goal: {
    type: Number,
    required: true
  },
  consumed: {
    type: Number,
    default: 0
  },
  completed: {
    type: Boolean,
    default: false
  },
  completedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Compound index for user and date
dailyWaterSchema.index({ user: 1, date: 1 }, { unique: true });

// Static method to update water stats
waterStatsSchema.statics.updateUserStats = async function(userId, goalJustCompleted = false) {
  const DailyWater = mongoose.model('DailyWater');
  
  let userStats = await this.findOne({ user: userId });
  if (!userStats) {
    userStats = new this({ user: userId });
  }
  
  // Only increment total completed days if a goal was just completed
  if (goalJustCompleted) {
    userStats.totalCompletedDays += 1;
  }
  
  // Calculate current streak by checking consecutive completed days
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  let streak = 0;
  let currentDate = new Date(today);
  
  // Check from today backwards
  while (true) {
    const dayStart = new Date(currentDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(currentDate);
    dayEnd.setHours(23, 59, 59, 999);
    
    const waterRecord = await DailyWater.findOne({
      user: userId,
      date: { $gte: dayStart, $lte: dayEnd },
      completed: true
    });
    
    if (!waterRecord) {
      // If it's today and we just completed the goal, don't break the streak yet
      const isToday = dayStart.getTime() === today.getTime();
      if (isToday && goalJustCompleted) {
        streak++;
      } else {
        break;
      }
    } else {
      streak++;
    }
    
    currentDate.setDate(currentDate.getDate() - 1);
    
    // Prevent infinite loop
    if (streak > 365) break;
  }
  
  userStats.currentStreak = streak;
  userStats.longestStreak = Math.max(userStats.longestStreak, streak);
  userStats.lastStreakUpdate = new Date();
  
  await userStats.save();
  return userStats;
};

// Static method to get user's complete stats
waterStatsSchema.statics.getUserStats = async function(userId) {
  let userStats = await this.findOne({ user: userId });
  if (!userStats) {
    userStats = new this({ user: userId });
    await userStats.save();
  }
  
  // Recalculate streak if not updated today (without incrementing total days)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  if (!userStats.lastStreakUpdate || userStats.lastStreakUpdate < today) {
    await this.updateUserStats(userId, false);
    userStats = await this.findOne({ user: userId });
  }
  
  return userStats;
};

const WaterStats = mongoose.model('WaterStats', waterStatsSchema);
const DailyWater = mongoose.model('DailyWater', dailyWaterSchema);

// Static method to recalculate total completed days from actual records
WaterStats.recalculateTotalDays = async function(userId) {
  const totalCompleted = await DailyWater.countDocuments({
    user: userId,
    completed: true
  });
  
  let userStats = await this.findOne({ user: userId });
  if (!userStats) {
    userStats = new this({ user: userId });
  }
  
  userStats.totalCompletedDays = totalCompleted;
  await userStats.save();
  
  return userStats;
};

module.exports = { WaterStats, DailyWater };
