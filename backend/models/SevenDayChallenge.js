const mongoose = require('mongoose');

const sevenDayChallengeSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  challengeNumber: {
    type: Number,
    required: true,
    default: 1
  },
  startDate: {
    type: Date,
    required: true,
    index: true
  },
  endDate: {
    type: Date,
    required: false // Set when challenge is completed
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'failed'],
    default: 'active',
    index: true
  },
  currentDay: {
    type: Number,
    min: 1,
    max: 7,
    default: 1
  },
  dailyProgress: [{
    day: {
      type: Number,
      min: 1,
      max: 7,
      required: true
    },
    date: {
      type: Date,
      required: true
    },
    goals: {
      dailyLogin: { type: Boolean, default: false },
      waterIntake: { type: Boolean, default: false },
      stepCount: { type: Boolean, default: false },
      habitCompletion: { type: Boolean, default: false }
    },
    allGoalsCompleted: {
      type: Boolean,
      default: false
    },
    completedAt: {
      type: Date,
      default: null
    }
  }],
  completedChallenges: {
    type: Number,
    default: 0 // How many 7-day challenges this user has completed
  },
  failureReason: {
    type: String,
    default: null
  }
}, { 
  timestamps: true,
  index: [
    { userId: 1, status: 1 },
    { userId: 1, challengeNumber: 1 }
  ]
});

// Helper function to get the current week's Saturday (start of challenge week)
sevenDayChallengeSchema.statics.getCurrentWeekSaturday = function() {
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0 = Sunday, 6 = Saturday
  
  // Calculate days to subtract to get to Saturday
  // Saturday = 6, so we need to go back (dayOfWeek + 1) % 7 days to get to Saturday
  let daysToSaturday;
  if (dayOfWeek === 6) { // Today is Saturday
    daysToSaturday = 0;
  } else { // Any other day
    daysToSaturday = (dayOfWeek + 1); // Days since last Saturday
  }
  
  const saturday = new Date(today);
  saturday.setDate(today.getDate() - daysToSaturday);
  saturday.setHours(0, 0, 0, 0);
  
  return saturday;
};

// Static method to get or create active challenge
sevenDayChallengeSchema.statics.getOrCreateActiveChallenge = async function(userId) {
  // Get the current week's Saturday (challenge week starts on Saturday)
  const currentWeekSaturday = this.getCurrentWeekSaturday();
  
  // Check if user has an active challenge for the current week
  let activeChallenge = await this.findOne({ 
    userId, 
    status: 'active',
    startDate: {
      $gte: currentWeekSaturday,
      $lt: new Date(currentWeekSaturday.getTime() + 7 * 24 * 60 * 60 * 1000) // Within this week
    }
  }).sort({ challengeNumber: -1 });
  
  if (!activeChallenge) {
    // Get the count of completed challenges for this user
    const completedCount = await this.countDocuments({ 
      userId, 
      status: 'completed' 
    });
    
    // Get the next challenge number
    const lastChallenge = await this.findOne({ userId }).sort({ challengeNumber: -1 });
    const nextChallengeNumber = lastChallenge ? lastChallenge.challengeNumber + 1 : 1;
    
    // Create new challenge starting from Saturday
    activeChallenge = new this({
      userId,
      challengeNumber: nextChallengeNumber,
      startDate: currentWeekSaturday,
      completedChallenges: completedCount,
      dailyProgress: []
    });
    
    await activeChallenge.save();
  }
  
  return activeChallenge;
};

// Method to update daily progress
sevenDayChallengeSchema.methods.updateDailyProgress = async function(dailyGoals) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // Calculate which day of the challenge this is (Saturday = 1, Sunday = 2, ..., Friday = 7)
  const startDate = new Date(this.startDate);
  startDate.setHours(0, 0, 0, 0);
  
  const daysDiff = Math.floor((today - startDate) / (1000 * 60 * 60 * 24)) + 1;
  
  // If more than 7 days have passed, challenge should be failed
  if (daysDiff > 7) {
    this.status = 'failed';
    this.failureReason = 'Challenge expired - more than 7 days elapsed';
    await this.save();
    return false;
  }
  
  // If today is before the challenge start date, don't update
  if (daysDiff < 1) {
    return false;
  }
  
  // Find existing progress for today or create new
  let todayProgress = this.dailyProgress.find(p => p.day === daysDiff);
  if (!todayProgress) {
    todayProgress = {
      day: daysDiff,
      date: today,
      goals: {
        dailyLogin: false,
        waterIntake: false,
        stepCount: false,
        habitCompletion: false
      },
      allGoalsCompleted: false,
      completedAt: null
    };
    this.dailyProgress.push(todayProgress);
  }
  
  // Update goals based on dailyGoals data
  todayProgress.goals.dailyLogin = dailyGoals.goals.dailyLogin.completed;
  todayProgress.goals.waterIntake = dailyGoals.goals.waterIntake.completed;
  todayProgress.goals.stepCount = dailyGoals.goals.stepCount.completed;
  todayProgress.goals.habitCompletion = dailyGoals.goals.habitCompletion ? dailyGoals.goals.habitCompletion.completed : false;
  
  // Check if all goals are completed
  const allCompleted = todayProgress.goals.dailyLogin && 
                      todayProgress.goals.waterIntake && 
                      todayProgress.goals.stepCount && 
                      todayProgress.goals.habitCompletion;
  
  todayProgress.allGoalsCompleted = allCompleted;
  if (allCompleted && !todayProgress.completedAt) {
    todayProgress.completedAt = new Date();
  }
  
  this.currentDay = daysDiff;
  
  // Check if challenge is completed (all 7 days done)
  if (daysDiff === 7 && allCompleted) {
    // Check if all previous days were also completed
    const allDaysCompleted = this.dailyProgress
      .filter(p => p.day <= 7)
      .every(p => p.allGoalsCompleted);
    
    if (allDaysCompleted) {
      this.status = 'completed';
      this.endDate = new Date();
      this.completedChallenges += 1;
    }
  }
  
  // Check for failure (missed a day)
  if (!allCompleted && daysDiff > 1) {
    // Check if any previous day was missed
    const missedDay = this.dailyProgress.find(p => 
      p.day < daysDiff && !p.allGoalsCompleted
    );
    
    if (missedDay) {
      this.status = 'failed';
      this.failureReason = `Missed goals on day ${missedDay.day}`;
    }
  }
  
  await this.save();
  return allCompleted;
};

// Method to get challenge summary
sevenDayChallengeSchema.methods.getSummary = function() {
  const completedDays = this.dailyProgress.filter(p => p.allGoalsCompleted).length;
  const currentStreak = this.dailyProgress
    .slice(0, this.currentDay)
    .reverse()
    .findIndex(p => !p.allGoalsCompleted);
  
  return {
    challengeNumber: this.challengeNumber,
    status: this.status,
    currentDay: this.currentDay,
    completedDays: completedDays,
    remainingDays: Math.max(0, 7 - this.currentDay),
    currentStreak: currentStreak === -1 ? this.currentDay : currentStreak,
    completedChallenges: this.completedChallenges,
    startDate: this.startDate,
    endDate: this.endDate,
    progressPercentage: Math.round((completedDays / 7) * 100)
  };
};

// Static method to get user's challenge statistics
sevenDayChallengeSchema.statics.getUserStats = async function(userId) {
  const totalChallenges = await this.countDocuments({ userId });
  const completedChallenges = await this.countDocuments({ 
    userId, 
    status: 'completed' 
  });
  const failedChallenges = await this.countDocuments({ 
    userId, 
    status: 'failed' 
  });
  
  const successRate = totalChallenges > 0 ? 
    Math.round((completedChallenges / totalChallenges) * 100) : 0;
  
  return {
    totalChallenges,
    completedChallenges,
    failedChallenges,
    successRate,
    currentChallenge: await this.findOne({ userId, status: 'active' })
  };
};

module.exports = mongoose.model('SevenDayChallenge', sevenDayChallengeSchema);
