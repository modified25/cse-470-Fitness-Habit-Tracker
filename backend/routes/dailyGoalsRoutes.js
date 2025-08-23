const express = require('express');
const router = express.Router();
const dailyGoalsController = require('../controllers/dailyGoalsController');
const authMiddleware = require('../middleware/authMiddleware');

// All routes require authentication
router.use(authMiddleware);

// Complete login goal (called when user logs in)
router.post('/complete-login', dailyGoalsController.completeLoginGoal);

// Complete water goal (called when water is added)
router.post('/complete-water', dailyGoalsController.completeWaterGoal);

// Complete step goal (called when steps are added)
router.post('/complete-steps', dailyGoalsController.completeStepGoal);

// Get daily goals progress
router.get('/daily', dailyGoalsController.getDailyGoals);

// Get monthly goals progress for calendar
router.get('/monthly', dailyGoalsController.getMonthlyGoalsProgress);

module.exports = router;
