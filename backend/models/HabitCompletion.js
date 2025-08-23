const mongoose = require('mongoose');

const habitCompletionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  habitId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Habit',
    required: true,
    index: true
  },
  completedAt: {
    type: Date,
    default: Date.now,
    required: true,
    index: true
  },
  date: {
    type: Date,
    required: true,
    index: true
  },
  streak: {
    type: Number,
    default: 1
  },
  note: {
    type: String,
    trim: true,
    maxlength: 500
  }
}, { 
  timestamps: true,
  index: [
    { userId: 1, habitId: 1, date: 1 },
    { userId: 1, date: 1 }
  ]
});

// Prevent duplicate completions for the same habit on the same date
habitCompletionSchema.index({ userId: 1, habitId: 1, date: 1 }, { unique: true });

// Static method to check if habit can be completed today
habitCompletionSchema.statics.canCompleteToday = async function(userId, habitId, habit) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  // Check if already completed today
  const todayCompletion = await this.findOne({
    userId,
    habitId,
    date: { $gte: today, $lt: tomorrow }
  });
  
  if (todayCompletion) {
    return { canComplete: false, reason: 'Already completed today' };
  }
  
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const currentDay = dayNames[today.getDay()];
  
  // Check frequency restrictions
  switch (habit.frequency) {
    case 'daily':
      return { canComplete: true, reason: 'Daily habit - can complete today' };
    
    case 'weekly':
      if (habit.daysOfWeek && habit.daysOfWeek.length > 0) {
        if (habit.daysOfWeek.includes(currentDay)) {
          // Check if already completed required times this week
          const startOfWeek = new Date(today);
          startOfWeek.setDate(today.getDate() - today.getDay());
          startOfWeek.setHours(0, 0, 0, 0);
          
          const endOfWeek = new Date(startOfWeek);
          endOfWeek.setDate(startOfWeek.getDate() + 7);
          
          const weekCompletions = await this.countDocuments({
            userId,
            habitId,
            date: { $gte: startOfWeek, $lt: endOfWeek }
          });
          
          if (weekCompletions >= habit.timesPerFrequency) {
            return { canComplete: false, reason: 'Weekly quota already completed' };
          }
          
          return { canComplete: true, reason: `Scheduled for ${currentDay}` };
        } else {
          return { canComplete: false, reason: `Not scheduled for ${currentDay}` };
        }
      } else {
        // If no specific days set, check weekly quota
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay());
        startOfWeek.setHours(0, 0, 0, 0);
        
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 7);
        
        const weekCompletions = await this.countDocuments({
          userId,
          habitId,
          date: { $gte: startOfWeek, $lt: endOfWeek }
        });
        
        if (weekCompletions >= habit.timesPerFrequency) {
          return { canComplete: false, reason: 'Weekly quota already completed' };
        }
        
        return { canComplete: true, reason: 'Weekly habit - can complete today' };
      }
    
    case 'monthly':
      // Check if already completed required times this month
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
      
      const monthCompletions = await this.countDocuments({
        userId,
        habitId,
        date: { $gte: startOfMonth, $lt: endOfMonth }
      });
      
      if (monthCompletions >= habit.timesPerFrequency) {
        return { canComplete: false, reason: 'Monthly quota already completed' };
      }
      
      return { canComplete: true, reason: 'Monthly habit - can complete today' };
    
    default:
      return { canComplete: false, reason: 'Invalid frequency' };
  }
};

// Static method to calculate streak
habitCompletionSchema.statics.calculateStreak = async function(userId, habitId, habit) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  let streak = 0;
  let currentDate = new Date(today);
  
  while (true) {
    const nextDate = new Date(currentDate);
    nextDate.setDate(currentDate.getDate() + 1);
    
    // Check if habit was completed on this date
    const completion = await this.findOne({
      userId,
      habitId,
      date: { $gte: currentDate, $lt: nextDate }
    });
    
    if (completion) {
      streak++;
      // Move to previous day based on frequency
      switch (habit.frequency) {
        case 'daily':
          currentDate.setDate(currentDate.getDate() - 1);
          break;
        case 'weekly':
          currentDate.setDate(currentDate.getDate() - 7);
          break;
        case 'monthly':
          currentDate.setMonth(currentDate.getMonth() - 1);
          break;
      }
    } else {
      break;
    }
  }
  
  return streak;
};

// Static method to get habit stats
habitCompletionSchema.statics.getHabitStats = async function(userId, habitId) {
  const totalCompletions = await this.countDocuments({ userId, habitId });
  const currentStreak = await this.calculateStreak(userId, habitId, { frequency: 'daily' }); // Will be updated with actual habit
  
  const firstCompletion = await this.findOne({ userId, habitId }).sort({ date: 1 });
  const lastCompletion = await this.findOne({ userId, habitId }).sort({ date: -1 });
  
  return {
    totalCompletions,
    currentStreak,
    firstCompletionDate: firstCompletion ? firstCompletion.date : null,
    lastCompletionDate: lastCompletion ? lastCompletion.date : null
  };
};

module.exports = mongoose.model('HabitCompletion', habitCompletionSchema);
