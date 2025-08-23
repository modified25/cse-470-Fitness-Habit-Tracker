const mongoose = require('mongoose');

// Individual daily step record
const stepSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  targetSteps: {
    type: Number,
    required: true,
    min: 1000,
    max: 50000,
    default: 10000
  },
  currentSteps: {
    type: Number,
    default: 0,
    min: 0
  },
  date: {
    type: Date,
    default: Date.now,
    required: true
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

// User's overall step statistics
const stepStatsSchema = new mongoose.Schema({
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

// Index for efficient queries
stepSchema.index({ user: 1, date: 1 }, { unique: true });
stepSchema.index({ user: 1, completed: 1 });

// Virtual for completion percentage
stepSchema.virtual('completionPercentage').get(function() {
  return Math.min(Math.round((this.currentSteps / this.targetSteps) * 100), 100);
});

// Method to check if goal is completed
stepSchema.methods.checkCompletion = function() {
  if (this.currentSteps >= this.targetSteps && !this.completed) {
    this.completed = true;
    this.completedAt = new Date();
    return true;
  }
  return false;
};

// Static method to update user stats after goal completion
stepSchema.statics.updateUserStats = async function(userId, goalJustCompleted = false) {
  const StepStats = mongoose.model('StepStats');
  
  let userStats = await StepStats.findOne({ user: userId });
  if (!userStats) {
    userStats = new StepStats({ user: userId });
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
    
    const stepRecord = await this.findOne({
      user: userId,
      date: { $gte: dayStart, $lte: dayEnd },
      completed: true
    });
    
    if (!stepRecord) {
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
stepSchema.statics.getUserStats = async function(userId) {
  const StepStats = mongoose.model('StepStats');
  
  let userStats = await StepStats.findOne({ user: userId });
  if (!userStats) {
    userStats = new StepStats({ user: userId });
    await userStats.save();
  }
  
  // Recalculate streak if not updated today (without incrementing total days)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  if (!userStats.lastStreakUpdate || userStats.lastStreakUpdate < today) {
    await this.updateUserStats(userId, false);
    userStats = await StepStats.findOne({ user: userId });
  }
  
  return userStats;
};

const Step = mongoose.model('Step', stepSchema);
const StepStats = mongoose.model('StepStats', stepStatsSchema);

// Static method to recalculate total completed days from actual records
StepStats.recalculateTotalDays = async function(userId) {
  const totalCompleted = await Step.countDocuments({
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

module.exports = { Step, StepStats };
