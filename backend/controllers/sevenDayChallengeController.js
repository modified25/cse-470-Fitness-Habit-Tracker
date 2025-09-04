const SevenDayChallenge = require('../models/SevenDayChallenge');
const DailyGoals = require('../models/DailyGoals');
const { checkChallengeBadges } = require('./badgeController');

// Get current active challenge
const getCurrentChallenge = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const activeChallenge = await SevenDayChallenge.getOrCreateActiveChallenge(userId);
    const summary = activeChallenge.getSummary();
    
    res.json({
      challenge: activeChallenge,
      summary: summary
    });
    
  } catch (err) {
    console.error('Error getting current challenge:', err);
    res.status(500).json({ error: err.message });
  }
};

// Update challenge progress (called when daily goals are completed)
const updateChallengeProgress = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get today's daily goals
    const today = new Date();
    const dailyGoals = await DailyGoals.findOne({
      userId,
      date: {
        $gte: new Date(today.setHours(0, 0, 0, 0)),
        $lt: new Date(today.setHours(23, 59, 59, 999))
      }
    });
    
    if (!dailyGoals) {
      return res.status(404).json({ message: 'No daily goals found for today' });
    }
    
    // Get or create active challenge
    const activeChallenge = await SevenDayChallenge.getOrCreateActiveChallenge(userId);
    
    // Update progress
    const dayCompleted = await activeChallenge.updateDailyProgress(dailyGoals);
    const summary = activeChallenge.getSummary();
    
    let message = 'Challenge progress updated';
    if (activeChallenge.status === 'completed') {
      message = `🎉 Congratulations! You've completed the 7-day challenge #${activeChallenge.challengeNumber}!`;
      
      // Check and award challenge completion badges
      try {
        const totalCompleted = await SevenDayChallenge.countDocuments({
          userId,
          status: 'completed'
        });
        await checkChallengeBadges(userId, 'challenge_complete', { totalCompleted });
      } catch (badgeErr) {
        console.log('Error checking challenge completion badges:', badgeErr);
      }
    } else if (activeChallenge.status === 'failed') {
      message = `Challenge #${activeChallenge.challengeNumber} failed. Don't worry, you can start a new one!`;
    } else if (dayCompleted) {
      message = `✅ Day ${summary.currentDay} completed! ${7 - summary.currentDay} days to go!`;
    }
    
    res.json({
      message: message,
      challenge: activeChallenge,
      summary: summary,
      dayCompleted: dayCompleted
    });
    
  } catch (err) {
    console.error('Error updating challenge progress:', err);
    res.status(500).json({ error: err.message });
  }
};

// Start a new challenge
const startNewChallenge = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Check if there's an active challenge for current week
    const currentWeekSaturday = SevenDayChallenge.getCurrentWeekSaturday();
    const existingChallenge = await SevenDayChallenge.findOne({ 
      userId, 
      status: 'active',
      startDate: {
        $gte: currentWeekSaturday,
        $lt: new Date(currentWeekSaturday.getTime() + 7 * 24 * 60 * 60 * 1000)
      }
    });
    
    if (existingChallenge) {
      return res.status(400).json({ 
        message: 'You already have an active challenge for this week (Saturday-Friday).',
        challenge: existingChallenge,
        summary: existingChallenge.getSummary()
      });
    }
    
    // Mark any other active challenges as failed if user wants to restart
    const otherActiveChallenge = await SevenDayChallenge.findOne({ 
      userId, 
      status: 'active' 
    });
    
    if (otherActiveChallenge) {
      otherActiveChallenge.status = 'failed';
      otherActiveChallenge.failureReason = 'User started new weekly challenge';
      await otherActiveChallenge.save();
    }
    
    // Create new challenge
    const newChallenge = await SevenDayChallenge.getOrCreateActiveChallenge(userId);
    const summary = newChallenge.getSummary();

    // Check and award challenge start badge
    try {
      await checkChallengeBadges(userId, 'challenge_start');
    } catch (badgeErr) {
      console.log('Error checking challenge start badges:', badgeErr);
    }
    
    res.json({
      message: `New 7-day challenge #${newChallenge.challengeNumber} started!`,
      challenge: newChallenge,
      summary: summary
    });
    
  } catch (err) {
    console.error('Error starting new challenge:', err);
    res.status(500).json({ error: err.message });
  }
};

// Get challenge history
const getChallengeHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10 } = req.query;
    
    const challenges = await SevenDayChallenge.find({ userId })
      .sort({ challengeNumber: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await SevenDayChallenge.countDocuments({ userId });
    
    const challengesWithSummary = challenges.map(challenge => ({
      ...challenge.toObject(),
      summary: challenge.getSummary()
    }));
    
    res.json({
      challenges: challengesWithSummary,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total: total
    });
    
  } catch (err) {
    console.error('Error getting challenge history:', err);
    res.status(500).json({ error: err.message });
  }
};

// Get user challenge statistics
const getChallengeStats = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const stats = await SevenDayChallenge.getUserStats(userId);
    
    res.json(stats);
    
  } catch (err) {
    console.error('Error getting challenge stats:', err);
    res.status(500).json({ error: err.message });
  }
};

// Get detailed challenge progress
const getChallengeDetails = async (req, res) => {
  try {
    const userId = req.user.id;
    const { challengeId } = req.params;
    
    const challenge = await SevenDayChallenge.findOne({ 
      _id: challengeId, 
      userId 
    });
    
    if (!challenge) {
      return res.status(404).json({ message: 'Challenge not found' });
    }
    
    const summary = challenge.getSummary();
    
    res.json({
      challenge: challenge,
      summary: summary
    });
    
  } catch (err) {
    console.error('Error getting challenge details:', err);
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  getCurrentChallenge,
  updateChallengeProgress,
  startNewChallenge,
  getChallengeHistory,
  getChallengeStats,
  getChallengeDetails
};
