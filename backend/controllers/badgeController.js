const Badge = require('../models/Badge');
const User = require('../models/User');

// Get user's badges
exports.getUserBadges = async (req, res) => {
  try {
    const userId = req.user.id;
    const badgeData = await Badge.getUserBadges(userId);
    
    res.json({
      success: true,
      data: badgeData
    });
  } catch (error) {
    console.error('Error fetching user badges:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch badges',
      error: error.message
    });
  }
};

// Get available badges (not yet earned)
exports.getAvailableBadges = async (req, res) => {
  try {
    const userId = req.user.id;
    const availableBadges = await Badge.getAvailableBadges(userId);
    
    res.json({
      success: true,
      data: availableBadges
    });
  } catch (error) {
    console.error('Error fetching available badges:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch available badges',
      error: error.message
    });
  }
};

// Get badge statistics
exports.getBadgeStats = async (req, res) => {
  try {
    const userId = req.user.id;
    const { stats } = await Badge.getUserBadges(userId);
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Error fetching badge stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch badge statistics',
      error: error.message
    });
  }
};

// Award badge manually (admin function)
exports.awardBadge = async (req, res) => {
  try {
    const { userId, badgeType } = req.body;
    
    if (!userId || !badgeType) {
      return res.status(400).json({
        success: false,
        message: 'User ID and badge type are required'
      });
    }
    
    // Check if user already has this badge
    const existingBadge = await Badge.findOne({ userId, badgeType });
    if (existingBadge) {
      return res.status(400).json({
        success: false,
        message: 'User already has this badge'
      });
    }
    
    // Award the badge using the static method
    const newBadges = await Badge.checkAndAwardBadges(userId, 'manual', { badgeType });
    
    res.json({
      success: true,
      message: 'Badge awarded successfully',
      data: newBadges
    });
  } catch (error) {
    console.error('Error awarding badge:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to award badge',
      error: error.message
    });
  }
};

// Helper function to check and award badges for login events
exports.checkLoginBadges = async (userId, loginStreak) => {
  try {
    const newBadges = await Badge.checkAndAwardBadges(userId, 'login', { 
      streak: loginStreak 
    });
    return newBadges;
  } catch (error) {
    console.error('Error checking login badges:', error);
    return [];
  }
};

// Helper function to check and award badges for water goal completion
exports.checkWaterBadges = async (userId, waterStreak, totalCompleted) => {
  try {
    const newBadges = await Badge.checkAndAwardBadges(userId, 'water_goal', { 
      streak: waterStreak,
      totalCompleted 
    });
    return newBadges;
  } catch (error) {
    console.error('Error checking water badges:', error);
    return [];
  }
};

// Helper function to check and award badges for step goal completion
exports.checkStepBadges = async (userId, stepStreak, totalSteps) => {
  try {
    const newBadges = await Badge.checkAndAwardBadges(userId, 'step_goal', { 
      streak: stepStreak,
      totalSteps 
    });
    return newBadges;
  } catch (error) {
    console.error('Error checking step badges:', error);
    return [];
  }
};

// Helper function to check and award badges for habit completion
exports.checkHabitBadges = async (userId, totalHabits) => {
  try {
    const newBadges = await Badge.checkAndAwardBadges(userId, 'habit_completion', { 
      totalHabits 
    });
    return newBadges;
  } catch (error) {
    console.error('Error checking habit badges:', error);
    return [];
  }
};

// Helper function to check and award badges for challenge events
exports.checkChallengeBadges = async (userId, eventType, challengeData = {}) => {
  try {
    const newBadges = await Badge.checkAndAwardBadges(userId, eventType, challengeData);
    return newBadges;
  } catch (error) {
    console.error('Error checking challenge badges:', error);
    return [];
  }
};

// Helper function to check for perfect day badges
exports.checkPerfectDayBadges = async (userId, consecutivePerfectDays) => {
  try {
    const newBadges = await Badge.checkAndAwardBadges(userId, 'perfect_day', { 
      consecutivePerfectDays 
    });
    return newBadges;
  } catch (error) {
    console.error('Error checking perfect day badges:', error);
    return [];
  }
};

// Get recent badges (last 10)
exports.getRecentBadges = async (req, res) => {
  try {
    const userId = req.user.id;
    const recentBadges = await Badge.find({ userId })
      .sort({ earnedAt: -1 })
      .limit(10);
    
    res.json({
      success: true,
      data: recentBadges
    });
  } catch (error) {
    console.error('Error fetching recent badges:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch recent badges',
      error: error.message
    });
  }
};
