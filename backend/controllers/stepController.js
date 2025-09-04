const { Step, StepStats } = require('../models/Step');
const DailyGoals = require('../models/DailyGoals');
const { checkStepBadges } = require('./badgeController');
const mongoose = require('mongoose');

// Get today's step record
const getTodaySteps = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    let stepRecord = await Step.findOne({
      user: req.user.id,
      date: { $gte: today, $lt: tomorrow }
    });

    if (!stepRecord) {
      // Create a new record for today if it doesn't exist
      stepRecord = new Step({
        user: req.user.id,
        targetSteps: 10000, // Default target
        currentSteps: 0,
        date: today // Ensure normalized date
      });
      await stepRecord.save();
    }

    // Get user stats including streak and total completed days
    const userStats = await Step.getUserStats(req.user.id);

    res.json({
      success: true,
      data: {
        ...stepRecord.toObject(),
        completionPercentage: stepRecord.completionPercentage,
        currentStreak: userStats.currentStreak,
        totalCompletedDays: userStats.totalCompletedDays,
        longestStreak: userStats.longestStreak
      }
    });
  } catch (error) {
    console.error('Error fetching today\'s steps:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching step data'
    });
  }
};

// Update step count
const updateSteps = async (req, res) => {
  try {
    const { steps } = req.body;
    
    if (!steps || steps < 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid step count'
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    let stepRecord = await Step.findOne({
      user: req.user.id,
      date: { $gte: today, $lt: tomorrow }
    });

    if (!stepRecord) {
      stepRecord = new Step({
        user: req.user.id,
        targetSteps: 10000,
        currentSteps: steps,
        date: today
      });
    } else {
      stepRecord.currentSteps = steps;
    }

    // Check if goal is completed
    const wasCompleted = stepRecord.completed;
    const isNowCompleted = stepRecord.checkCompletion();

    await stepRecord.save();

    // Update user stats if goal was just completed
    if (isNowCompleted && !wasCompleted) {
      await Step.updateUserStats(req.user.id, true);
    }

    // Update daily goals
    try {
      const dailyGoals = await DailyGoals.getOrCreateDailyGoals(req.user.id, today);
      
      if (stepRecord.currentSteps >= stepRecord.targetSteps && !dailyGoals.goals.stepCount.completed) {
        // Calculate streak
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayGoals = await DailyGoals.findOne({
          userId: req.user.id,
          date: {
            $gte: new Date(yesterday.setHours(0, 0, 0, 0)),
            $lt: new Date(yesterday.setHours(23, 59, 59, 999))
          }
        });
        
        let currentStreak = 1;
        if (yesterdayGoals && yesterdayGoals.goals.stepCount.completed) {
          currentStreak = yesterdayGoals.goals.stepCount.streak + 1;
        }
        
        dailyGoals.goals.stepCount.completed = true;
        dailyGoals.goals.stepCount.completedAt = new Date();
        dailyGoals.goals.stepCount.streak = currentStreak;

        // Check and award step badges
        try {
          // Get total steps from all records
          const totalStepsData = await Step.aggregate([
            { $match: { user: new mongoose.Types.ObjectId(req.user.id) } },
            { $group: { _id: null, totalSteps: { $sum: '$currentSteps' } } }
          ]);
          const totalSteps = totalStepsData[0]?.totalSteps || 0;
          await checkStepBadges(req.user.id, currentStreak, totalSteps);
        } catch (badgeErr) {
          console.log('Error checking step badges:', badgeErr);
        }
      }
      
      dailyGoals.goals.stepCount.steps = stepRecord.currentSteps;
      dailyGoals.updateCompletionStats();
      await dailyGoals.save();
    } catch (goalErr) {
      console.log('Error updating daily goals:', goalErr);
      // Don't fail step update if goal update fails
    }

    // Get updated user stats
    const userStats = await Step.getUserStats(req.user.id);

    res.json({
      success: true,
      data: {
        ...stepRecord.toObject(),
        completionPercentage: stepRecord.completionPercentage,
        currentStreak: userStats.currentStreak,
        totalCompletedDays: userStats.totalCompletedDays,
        longestStreak: userStats.longestStreak,
        justCompleted: isNowCompleted && !wasCompleted
      }
    });
  } catch (error) {
    console.error('Error updating steps:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating step count'
    });
  }
};

// Update step target
const updateStepTarget = async (req, res) => {
  try {
    const { targetSteps } = req.body;
    
    if (!targetSteps || targetSteps < 1000 || targetSteps > 50000) {
      return res.status(400).json({
        success: false,
        message: 'Target steps must be between 1000 and 50000'
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    let stepRecord = await Step.findOne({
      user: req.user.id,
      date: { $gte: today, $lt: tomorrow }
    });

    if (!stepRecord) {
      stepRecord = new Step({
        user: req.user.id,
        targetSteps,
        currentSteps: 0,
        date: today
      });
    } else {
      stepRecord.targetSteps = targetSteps;
      // Recheck completion status
      stepRecord.checkCompletion();
    }

    await stepRecord.save();

    const streak = await Step.getUserStreak(req.user.id);

    res.json({
      success: true,
      data: {
        ...stepRecord.toObject(),
        completionPercentage: stepRecord.completionPercentage,
        streak
      }
    });
  } catch (error) {
    console.error('Error updating step target:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating step target'
    });
  }
};

// Get step history
const getStepHistory = async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));
    startDate.setHours(0, 0, 0, 0);

    const stepHistory = await Step.find({
      user: req.user.id,
      date: { $gte: startDate }
    }).sort({ date: -1 });

    const completedDays = stepHistory.filter(record => record.completed).length;
    const streak = await Step.getUserStreak(req.user.id);

    res.json({
      success: true,
      data: {
        history: stepHistory,
        completedDays,
        totalDays: stepHistory.length,
        streak,
        completionRate: stepHistory.length > 0 ? Math.round((completedDays / stepHistory.length) * 100) : 0
      }
    });
  } catch (error) {
    console.error('Error fetching step history:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching step history'
    });
  }
};

// Get step statistics
const getStepStats = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Total steps this week
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - 7);
    weekStart.setHours(0, 0, 0, 0);

    const weeklySteps = await Step.aggregate([
      {
        $match: {
          user: mongoose.Types.ObjectId(userId),
          date: { $gte: weekStart }
        }
      },
      {
        $group: {
          _id: null,
          totalSteps: { $sum: '$currentSteps' },
          completedDays: {
            $sum: { $cond: ['$completed', 1, 0] }
          },
          averageSteps: { $avg: '$currentSteps' }
        }
      }
    ]);

    // Current streak
    const streak = await Step.getUserStreak(userId);

    // Best day this month
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const bestDay = await Step.findOne({
      user: userId,
      date: { $gte: monthStart }
    }).sort({ currentSteps: -1 });

    const stats = weeklySteps[0] || {
      totalSteps: 0,
      completedDays: 0,
      averageSteps: 0
    };

    res.json({
      success: true,
      data: {
        weeklyTotalSteps: stats.totalSteps,
        weeklyCompletedDays: stats.completedDays,
        weeklyAverageSteps: Math.round(stats.averageSteps || 0),
        currentStreak: streak,
        bestDaySteps: bestDay ? bestDay.currentSteps : 0,
        bestDayDate: bestDay ? bestDay.date : null
      }
    });
  } catch (error) {
    console.error('Error fetching step statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching step statistics'
    });
  }
};

module.exports = {
  getTodaySteps,
  updateSteps,
  updateStepTarget,
  getStepHistory,
  getStepStats
};
