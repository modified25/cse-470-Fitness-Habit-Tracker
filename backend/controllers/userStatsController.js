const UserStats = require('../models/UserStats');

// Get user login stats
const getUserStats = async (req, res) => {
  try {
    const userId = req.user.id;
    let stats = await UserStats.getOrCreate(userId);
    
    // Update login streak for today's check-in
    stats = stats.updateLoginStreak();
    await stats.save();
    
    // Return formatted stats
    res.json({
      success: true,
      data: {
        totalLoginDays: stats.totalLoginDays,
        currentStreak: stats.currentStreak,
        longestStreak: stats.longestStreak,
        missedDays: stats.missedDays,
        lastLoginDate: stats.lastLoginDate,
        streakStartDate: stats.streakStartDate,
        hasLoggedInToday: stats.hasLoggedInToday()
      }
    });
  } catch (error) {
    console.error('Error getting user stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user stats',
      error: error.message
    });
  }
};

// Manual check-in (optional - can be called when user explicitly checks in)
const checkIn = async (req, res) => {
  try {
    const userId = req.user.id;
    let stats = await UserStats.getOrCreate(userId);
    
    if (stats.hasLoggedInToday()) {
      return res.json({
        success: true,
        message: 'Already checked in today',
        data: {
          totalLoginDays: stats.totalLoginDays,
          currentStreak: stats.currentStreak,
          longestStreak: stats.longestStreak,
          missedDays: stats.missedDays,
          lastLoginDate: stats.lastLoginDate,
          hasLoggedInToday: true
        }
      });
    }
    
    // Update login streak
    stats = stats.updateLoginStreak();
    await stats.save();
    
    res.json({
      success: true,
      message: 'Check-in successful!',
      data: {
        totalLoginDays: stats.totalLoginDays,
        currentStreak: stats.currentStreak,
        longestStreak: stats.longestStreak,
        missedDays: stats.missedDays,
        lastLoginDate: stats.lastLoginDate,
        hasLoggedInToday: true,
        streakIncreased: true
      }
    });
  } catch (error) {
    console.error('Error during check-in:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check in',
      error: error.message
    });
  }
};

// Get login history (last 30 days)
const getLoginHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const stats = await UserStats.findOne({ userId });
    
    if (!stats) {
      return res.json({
        success: true,
        data: []
      });
    }
    
    // Get last 30 days of login history
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentHistory = stats.loginHistory
      .filter(login => new Date(login.date) >= thirtyDaysAgo)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    
    res.json({
      success: true,
      data: recentHistory
    });
  } catch (error) {
    console.error('Error getting login history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get login history',
      error: error.message
    });
  }
};

// Reset streak (admin function or for testing)
const resetStreak = async (req, res) => {
  try {
    const userId = req.user.id;
    const stats = await UserStats.findOne({ userId });
    
    if (stats) {
      stats.currentStreak = 0;
      stats.totalLoginDays = 0;
      stats.longestStreak = 0;
      stats.missedDays = 0;
      stats.lastLoginDate = null;
      stats.streakStartDate = null;
      stats.loginHistory = [];
      await stats.save();
    }
    
    res.json({
      success: true,
      message: 'Streak reset successfully'
    });
  } catch (error) {
    console.error('Error resetting streak:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reset streak',
      error: error.message
    });
  }
};

module.exports = {
  getUserStats,
  checkIn,
  getLoginHistory,
  resetStreak
};
