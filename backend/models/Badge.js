const mongoose = require('mongoose');

const badgeSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  badgeType: {
    type: String,
    required: true,
    enum: [
      // Login badges
      'first_login', 'login_streak_7', 'login_streak_30', 'login_streak_100',
      // Water intake badges
      'first_water_goal', 'water_streak_7', 'water_streak_30', 'water_champion',
      // Step counter badges
      'first_steps', 'step_master', 'marathon_walker', 'daily_stepper',
      // Habit badges
      'habit_starter', 'habit_consistency', 'habit_master', 'habit_legend',
      // 7-day challenge badges
      'challenge_starter', 'challenge_completer', 'challenge_master', 'challenge_legend',
      // Special achievement badges
      'perfect_day', 'perfect_week', 'wellness_warrior', 'fitness_guru'
    ]
  },
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  icon: {
    type: String,
    required: true
  },
  color: {
    type: String,
    required: true,
    default: '#3B82F6'
  },
  category: {
    type: String,
    required: true,
    enum: ['login', 'water', 'steps', 'habits', 'challenge', 'special']
  },
  rarity: {
    type: String,
    required: true,
    enum: ['common', 'rare', 'epic', 'legendary'],
    default: 'common'
  },
  earnedAt: {
    type: Date,
    default: Date.now
  },
  progress: {
    current: { type: Number, default: 0 },
    required: { type: Number, default: 1 }
  }
}, { 
  timestamps: true,
  index: [
    { userId: 1, badgeType: 1 },
    { userId: 1, category: 1 },
    { userId: 1, earnedAt: -1 }
  ]
});

// Prevent duplicate badges for the same user and type
badgeSchema.index({ userId: 1, badgeType: 1 }, { unique: true });

// Badge definitions with metadata
const BADGE_DEFINITIONS = {
  // Login badges
  first_login: {
    title: 'Welcome Aboard!',
    description: 'Completed your first login',
    icon: '👋',
    color: '#10B981',
    category: 'login',
    rarity: 'common',
    requirement: 1
  },
  login_streak_7: {
    title: 'Weekly Warrior',
    description: 'Logged in for 7 consecutive days',
    icon: '🔥',
    color: '#F59E0B',
    category: 'login',
    rarity: 'rare',
    requirement: 7
  },
  login_streak_30: {
    title: 'Monthly Master',
    description: 'Logged in for 30 consecutive days',
    icon: '🏆',
    color: '#EF4444',
    category: 'login',
    rarity: 'epic',
    requirement: 30
  },
  login_streak_100: {
    title: 'Dedication Legend',
    description: 'Logged in for 100 consecutive days',
    icon: '👑',
    color: '#8B5CF6',
    category: 'login',
    rarity: 'legendary',
    requirement: 100
  },

  // Water intake badges
  first_water_goal: {
    title: 'Hydration Hero',
    description: 'Completed your first water goal',
    icon: '💧',
    color: '#3B82F6',
    category: 'water',
    rarity: 'common',
    requirement: 1
  },
  water_streak_7: {
    title: 'Aqua Achiever',
    description: 'Met water goal for 7 days straight',
    icon: '🌊',
    color: '#06B6D4',
    category: 'water',
    rarity: 'rare',
    requirement: 7
  },
  water_streak_30: {
    title: 'Hydration Master',
    description: 'Met water goal for 30 days straight',
    icon: '🏖️',
    color: '#0EA5E9',
    category: 'water',
    rarity: 'epic',
    requirement: 30
  },
  water_champion: {
    title: 'H2O Champion',
    description: 'Completed 100 water goals',
    icon: '🏅',
    color: '#1D4ED8',
    category: 'water',
    rarity: 'legendary',
    requirement: 100
  },

  // Step counter badges
  first_steps: {
    title: 'First Steps',
    description: 'Completed your first step goal',
    icon: '👟',
    color: '#10B981',
    category: 'steps',
    rarity: 'common',
    requirement: 1
  },
  daily_stepper: {
    title: 'Daily Stepper',
    description: 'Met step goal for 7 days',
    icon: '🚶',
    color: '#059669',
    category: 'steps',
    rarity: 'rare',
    requirement: 7
  },
  step_master: {
    title: 'Step Master',
    description: 'Met step goal for 30 days',
    icon: '🏃',
    color: '#047857',
    category: 'steps',
    rarity: 'epic',
    requirement: 30
  },
  marathon_walker: {
    title: 'Marathon Walker',
    description: 'Walked over 1 million steps total',
    icon: '🎯',
    color: '#065F46',
    category: 'steps',
    rarity: 'legendary',
    requirement: 1000000
  },

  // Habit badges
  habit_starter: {
    title: 'Habit Starter',
    description: 'Completed your first habit',
    icon: '⭐',
    color: '#F59E0B',
    category: 'habits',
    rarity: 'common',
    requirement: 1
  },
  habit_consistency: {
    title: 'Consistency King',
    description: 'Completed 50 habits',
    icon: '🎖️',
    color: '#D97706',
    category: 'habits',
    rarity: 'rare',
    requirement: 50
  },
  habit_master: {
    title: 'Habit Master',
    description: 'Completed 200 habits',
    icon: '🏆',
    color: '#B45309',
    category: 'habits',
    rarity: 'epic',
    requirement: 200
  },
  habit_legend: {
    title: 'Habit Legend',
    description: 'Completed 500 habits',
    icon: '💎',
    color: '#92400E',
    category: 'habits',
    rarity: 'legendary',
    requirement: 500
  },

  // 7-day challenge badges
  challenge_starter: {
    title: 'Challenge Starter',
    description: 'Started your first 7-day challenge',
    icon: '🚀',
    color: '#8B5CF6',
    category: 'challenge',
    rarity: 'common',
    requirement: 1
  },
  challenge_completer: {
    title: 'Challenge Completer',
    description: 'Completed your first 7-day challenge',
    icon: '🎉',
    color: '#7C3AED',
    category: 'challenge',
    rarity: 'rare',
    requirement: 1
  },
  challenge_master: {
    title: 'Challenge Master',
    description: 'Completed 5 seven-day challenges',
    icon: '🔱',
    color: '#6D28D9',
    category: 'challenge',
    rarity: 'epic',
    requirement: 5
  },
  challenge_legend: {
    title: 'Challenge Legend',
    description: 'Completed 20 seven-day challenges',
    icon: '🌟',
    color: '#5B21B6',
    category: 'challenge',
    rarity: 'legendary',
    requirement: 20
  },

  // Special achievement badges
  perfect_day: {
    title: 'Perfect Day',
    description: 'Completed all daily goals in one day',
    icon: '✨',
    color: '#EC4899',
    category: 'special',
    rarity: 'rare',
    requirement: 1
  },
  perfect_week: {
    title: 'Perfect Week',
    description: 'Completed all goals for 7 consecutive days',
    icon: '🌈',
    color: '#DB2777',
    category: 'special',
    rarity: 'epic',
    requirement: 7
  },
  wellness_warrior: {
    title: 'Wellness Warrior',
    description: 'Maintained all streaks for 30 days',
    icon: '⚔️',
    color: '#BE185D',
    category: 'special',
    rarity: 'epic',
    requirement: 30
  },
  fitness_guru: {
    title: 'Fitness Guru',
    description: 'Master of all fitness domains',
    icon: '🧘',
    color: '#9D174D',
    category: 'special',
    rarity: 'legendary',
    requirement: 1
  }
};

// Static method to check and award badges
badgeSchema.statics.checkAndAwardBadges = async function(userId, eventType, eventData = {}) {
  const badgesToCheck = [];
  
  switch (eventType) {
    case 'login':
      badgesToCheck.push('first_login');
      if (eventData.streak >= 7) badgesToCheck.push('login_streak_7');
      if (eventData.streak >= 30) badgesToCheck.push('login_streak_30');
      if (eventData.streak >= 100) badgesToCheck.push('login_streak_100');
      break;
      
    case 'water_goal':
      badgesToCheck.push('first_water_goal');
      if (eventData.streak >= 7) badgesToCheck.push('water_streak_7');
      if (eventData.streak >= 30) badgesToCheck.push('water_streak_30');
      if (eventData.totalCompleted >= 100) badgesToCheck.push('water_champion');
      break;
      
    case 'step_goal':
      badgesToCheck.push('first_steps');
      if (eventData.streak >= 7) badgesToCheck.push('daily_stepper');
      if (eventData.streak >= 30) badgesToCheck.push('step_master');
      if (eventData.totalSteps >= 1000000) badgesToCheck.push('marathon_walker');
      break;
      
    case 'habit_completion':
      badgesToCheck.push('habit_starter');
      if (eventData.totalHabits >= 50) badgesToCheck.push('habit_consistency');
      if (eventData.totalHabits >= 200) badgesToCheck.push('habit_master');
      if (eventData.totalHabits >= 500) badgesToCheck.push('habit_legend');
      break;
      
    case 'challenge_start':
      badgesToCheck.push('challenge_starter');
      break;
      
    case 'challenge_complete':
      badgesToCheck.push('challenge_completer');
      if (eventData.totalCompleted >= 5) badgesToCheck.push('challenge_master');
      if (eventData.totalCompleted >= 20) badgesToCheck.push('challenge_legend');
      break;
      
    case 'perfect_day':
      badgesToCheck.push('perfect_day');
      if (eventData.consecutivePerfectDays >= 7) badgesToCheck.push('perfect_week');
      if (eventData.consecutivePerfectDays >= 30) badgesToCheck.push('wellness_warrior');
      break;
  }
  
  const newBadges = [];
  
  for (const badgeType of badgesToCheck) {
    // Check if user already has this badge
    const existingBadge = await this.findOne({ userId, badgeType });
    if (!existingBadge) {
      const badgeDefinition = BADGE_DEFINITIONS[badgeType];
      if (badgeDefinition) {
        const newBadge = new this({
          userId,
          badgeType,
          title: badgeDefinition.title,
          description: badgeDefinition.description,
          icon: badgeDefinition.icon,
          color: badgeDefinition.color,
          category: badgeDefinition.category,
          rarity: badgeDefinition.rarity
        });
        
        await newBadge.save();
        newBadges.push(newBadge);
      }
    }
  }
  
  return newBadges;
};

// Static method to get user's badges grouped by category
badgeSchema.statics.getUserBadges = async function(userId) {
  const badges = await this.find({ userId }).sort({ earnedAt: -1 });
  
  const groupedBadges = {
    login: [],
    water: [],
    steps: [],
    habits: [],
    challenge: [],
    special: []
  };
  
  badges.forEach(badge => {
    if (groupedBadges[badge.category]) {
      groupedBadges[badge.category].push(badge);
    }
  });
  
  const stats = {
    total: badges.length,
    byRarity: {
      common: badges.filter(b => b.rarity === 'common').length,
      rare: badges.filter(b => b.rarity === 'rare').length,
      epic: badges.filter(b => b.rarity === 'epic').length,
      legendary: badges.filter(b => b.rarity === 'legendary').length
    },
    byCategory: {
      login: groupedBadges.login.length,
      water: groupedBadges.water.length,
      steps: groupedBadges.steps.length,
      habits: groupedBadges.habits.length,
      challenge: groupedBadges.challenge.length,
      special: groupedBadges.special.length
    }
  };
  
  return { badges: groupedBadges, stats };
};

// Static method to get available badges (not yet earned)
badgeSchema.statics.getAvailableBadges = async function(userId) {
  const earnedBadges = await this.find({ userId }).select('badgeType');
  const earnedTypes = earnedBadges.map(b => b.badgeType);
  
  const availableBadges = [];
  for (const [badgeType, definition] of Object.entries(BADGE_DEFINITIONS)) {
    if (!earnedTypes.includes(badgeType)) {
      availableBadges.push({
        badgeType,
        ...definition
      });
    }
  }
  
  return availableBadges;
};

module.exports = mongoose.model('Badge', badgeSchema);
