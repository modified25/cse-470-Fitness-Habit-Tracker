// backend/models/Water.js
const mongoose = require('mongoose');

const waterSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  goal: { type: Number, default: 2000 },        // stored in milliliters (ml)
  consumed: { type: Number, default: 0 },       // ml consumed today
  completionsCount: { type: Number, default: 0 },// total days user completed goal (all time)
  currentStreak: { type: Number, default: 0 },   // consecutive days of goal completion
  longestStreak: { type: Number, default: 0 },   // best streak ever achieved
  lastUpdated: { type: Date, default: null },   // last time consumed was updated (used for daily reset)
  lastCompletedAt: { type: Date, default: null }, // when they last completed a goal (to avoid double counting same day)
  lastStreakUpdate: { type: Date, default: null } // last time streak was calculated
}, { timestamps: true });

// Method to check and update streak
waterSchema.methods.updateStreak = async function() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  // If last streak update was today, don't recalculate
  if (this.lastStreakUpdate && this.lastStreakUpdate >= today) {
    return this.currentStreak;
  }
  
  // Calculate current streak by checking backwards from today
  let streak = 0;
  let currentDate = new Date(today);
  
  // Check if today's goal is completed
  if (this.consumed >= this.goal && this.lastCompletedAt >= today) {
    streak = 1;
    currentDate.setDate(currentDate.getDate() - 1);
    
    // Check previous days
    while (true) {
      const dayStart = new Date(currentDate);
      const dayEnd = new Date(currentDate);
      dayEnd.setHours(23, 59, 59, 999);
      
      // For this simplified version, we'll track based on completion dates
      // In a more complex system, you'd have daily records
      const wasCompleted = await this.constructor.findOne({
        user: this.user,
        lastCompletedAt: { $gte: dayStart, $lte: dayEnd }
      });
      
      if (!wasCompleted) break;
      
      streak++;
      currentDate.setDate(currentDate.getDate() - 1);
      
      // Prevent infinite loop - max reasonable check
      if (streak > 365) break;
    }
  }
  
  this.currentStreak = streak;
  this.longestStreak = Math.max(this.longestStreak, streak);
  this.lastStreakUpdate = today;
  
  return streak;
};

module.exports = mongoose.model('Water', waterSchema);
