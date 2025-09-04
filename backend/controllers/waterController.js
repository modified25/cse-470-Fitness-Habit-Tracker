// backend/controllers/waterController.js
const Water = require('../models/Water');
const { WaterStats, DailyWater } = require('../models/WaterStats');
const DailyGoals = require('../models/DailyGoals');
const { checkWaterBadges } = require('./badgeController');

const getUserId = (req) => {
  // be flexible with different token payload shapes
  return req.user?.id || req.user?._id || req.user?.userId || req.user?.uid || req.user?.sub;
};

const isSameDay = (d1, d2) => {
  if (!d1 || !d2) return false;
  return d1.getFullYear() === d2.getFullYear() &&
         d1.getMonth() === d2.getMonth() &&
         d1.getDate() === d2.getDate();
};

const getTodayRecord = async (userId) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  let dailyRecord = await DailyWater.findOne({
    user: userId,
    date: { $gte: today, $lt: tomorrow }
  });
  
  if (!dailyRecord) {
    // Get user's current goal from main water record or use default
    let water = await Water.findOne({ user: userId });
    const goal = water ? water.goal : 2000;
    
    dailyRecord = new DailyWater({
      user: userId,
      date: today, // Ensure normalized date
      goal: goal,
      consumed: 0
    });
    await dailyRecord.save();
  }
  
  return dailyRecord;
};

exports.getWater = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(400).json({ message: 'Invalid token payload' });

    // Get today's record
    const dailyRecord = await getTodayRecord(userId);
    
    // Get user's overall stats
    let waterStats = await WaterStats.getUserStats(userId);

    // Maintain compatibility with existing frontend by keeping main Water record
    let water = await Water.findOne({ user: userId });
    if (!water) {
      water = await Water.create({
        user: userId,
        goal: dailyRecord.goal,
        consumed: dailyRecord.consumed,
        completionsCount: waterStats.totalCompletedDays,
        currentStreak: waterStats.currentStreak,
        longestStreak: waterStats.longestStreak,
        lastUpdated: new Date()
      });
    } else {
      // Sync with daily record
      water.consumed = dailyRecord.consumed;
      water.completionsCount = waterStats.totalCompletedDays;
      water.currentStreak = waterStats.currentStreak;
      water.longestStreak = waterStats.longestStreak;
      await water.save();
    }

    res.json({
      ...water.toObject(),
      currentStreak: waterStats.currentStreak,
      totalCompletedDays: waterStats.totalCompletedDays,
      longestStreak: waterStats.longestStreak
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error getting water data' });
  }
};

exports.addDrink = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(400).json({ message: 'Invalid token payload' });

    let amount = Number(req.body.amount || 250); // default 250 ml
    if (Number.isNaN(amount) || amount <= 0) amount = 250;

    // Get today's record
    const dailyRecord = await getTodayRecord(userId);
    const prevConsumed = dailyRecord.consumed;
    
    dailyRecord.consumed += amount;
    
    // Check if goal is newly completed
    const justCompleted = prevConsumed < dailyRecord.goal && dailyRecord.consumed >= dailyRecord.goal && !dailyRecord.completed;
    
    if (justCompleted) {
      dailyRecord.completed = true;
      dailyRecord.completedAt = new Date();
      
      // Update user stats with goal just completed flag
      await WaterStats.updateUserStats(userId, true);
    }
    
    await dailyRecord.save();
    
    // Update daily goals
    try {
      const today = new Date();
      const dailyGoals = await DailyGoals.getOrCreateDailyGoals(userId, today);
      
      if (dailyRecord.consumed >= dailyRecord.goal && !dailyGoals.goals.waterIntake.completed) {
        // Calculate streak
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayGoals = await DailyGoals.findOne({
          userId,
          date: {
            $gte: new Date(yesterday.setHours(0, 0, 0, 0)),
            $lt: new Date(yesterday.setHours(23, 59, 59, 999))
          }
        });
        
        let currentStreak = 1;
        if (yesterdayGoals && yesterdayGoals.goals.waterIntake.completed) {
          currentStreak = yesterdayGoals.goals.waterIntake.streak + 1;
        }
        
        dailyGoals.goals.waterIntake.completed = true;
        dailyGoals.goals.waterIntake.completedAt = new Date();
        dailyGoals.goals.waterIntake.streak = currentStreak;

        // Check and award water badges
        try {
          // Get total water goals completed
          const totalWaterGoals = await DailyGoals.countDocuments({
            userId,
            'goals.waterIntake.completed': true
          });
          await checkWaterBadges(userId, currentStreak, totalWaterGoals);
        } catch (badgeErr) {
          console.log('Error checking water badges:', badgeErr);
        }
      }
      
      dailyGoals.goals.waterIntake.amount = dailyRecord.consumed;
      dailyGoals.updateCompletionStats();
      await dailyGoals.save();
    } catch (goalErr) {
      console.log('Error updating daily goals:', goalErr);
      // Don't fail water update if goal update fails
    }
    
    // Update main water record for compatibility
    let water = await Water.findOne({ user: userId });
    if (!water) {
      water = new Water({
        user: userId,
        goal: dailyRecord.goal,
        consumed: dailyRecord.consumed,
        lastUpdated: new Date()
      });
    } else {
      water.consumed = dailyRecord.consumed;
      water.lastUpdated = new Date();
    }
    
    // Get updated stats
    const waterStats = await WaterStats.findOne({ user: userId });
    water.completionsCount = waterStats ? waterStats.totalCompletedDays : 0;
    water.currentStreak = waterStats ? waterStats.currentStreak : 0;
    water.longestStreak = waterStats ? waterStats.longestStreak : 0;
    
    await water.save();
    
    res.json({
      ...water.toObject(),
      currentStreak: waterStats ? waterStats.currentStreak : 0,
      totalCompletedDays: waterStats ? waterStats.totalCompletedDays : 0,
      longestStreak: waterStats ? waterStats.longestStreak : 0,
      justCompleted
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error adding drink' });
  }
};

exports.updateGoal = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(400).json({ message: 'Invalid token payload' });

    const goal = Number(req.body.goal);
    if (Number.isNaN(goal) || goal <= 0) {
      return res.status(400).json({ message: 'Invalid goal value' });
    }

    let water = await Water.findOne({ user: userId });
    const now = new Date();
    if (!water) {
      water = await Water.create({
        user: userId,
        goal,
        consumed: 0,
        lastUpdated: now
      });
      return res.json(water);
    }

    // Reset day if needed
    if (!water.lastUpdated || !isSameDay(now, water.lastUpdated)) {
      water.consumed = 0;
      water.lastUpdated = now;
    }

    water.goal = goal;

    // If current consumed already meets new goal and it wasn't counted today, count completion
    if (water.consumed >= water.goal) {
      if (!water.lastCompletedAt || !isSameDay(now, water.lastCompletedAt)) {
        water.completionsCount = (water.completionsCount || 0) + 1;
        water.lastCompletedAt = now;
      }
    }

    await water.save();
    res.json(water);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error updating goal' });
  }
};

exports.reset = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(400).json({ message: 'Invalid token payload' });

    const now = new Date();
    let water = await Water.findOne({ user: userId });
    if (!water) {
      water = await Water.create({
        user: userId,
        goal: 2000,
        consumed: 0,
        lastUpdated: now
      });
      return res.json(water);
    }

    water.consumed = 0;
    water.lastUpdated = now;
    // completionsCount left unchanged
    await water.save();
    res.json(water);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error resetting water data' });
  }
};
