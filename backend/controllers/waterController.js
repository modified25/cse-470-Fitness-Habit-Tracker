// backend/controllers/waterController.js
const Water = require('../models/Water');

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

exports.getWater = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(400).json({ message: 'Invalid token payload' });

    let water = await Water.findOne({ user: userId });

    if (!water) {
      water = await Water.create({
        user: userId,
        goal: 2000,
        consumed: 0,
        lastUpdated: new Date()
      });
      return res.json(water);
    }

    const now = new Date();
    if (!water.lastUpdated || !isSameDay(now, water.lastUpdated)) {
      // daily reset
      water.consumed = 0;
      water.lastUpdated = now;
      await water.save();
    }

    res.json(water);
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

    let water = await Water.findOne({ user: userId });
    const now = new Date();

    if (!water) {
      water = await Water.create({
        user: userId,
        goal: 2000,
        consumed: 0,
        lastUpdated: now
      });
    }

    // reset if new day
    if (!water.lastUpdated || !isSameDay(now, water.lastUpdated)) {
      water.consumed = 0;
    }

    const prevConsumed = water.consumed;
    water.consumed += amount;
    water.lastUpdated = now;

    // if the user crosses the goal now and hasn't already been counted today
    if (prevConsumed < water.goal && water.consumed >= water.goal) {
      if (!water.lastCompletedAt || !isSameDay(now, water.lastCompletedAt)) {
        water.completionsCount = (water.completionsCount || 0) + 1;
        water.lastCompletedAt = now;
      }
    }

    await water.save();
    res.json(water);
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
