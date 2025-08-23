const express = require('express');
const {
  getTodaySteps,
  updateSteps,
  updateStepTarget,
  getStepHistory,
  getStepStats
} = require('../controllers/stepController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// All routes are protected
router.use(authMiddleware);

// @route   GET /api/steps/today
// @desc    Get today's step record
// @access  Private
router.get('/today', getTodaySteps);

// @route   PUT /api/steps/update
// @desc    Update current step count
// @access  Private
router.put('/update', updateSteps);

// @route   PUT /api/steps/target
// @desc    Update step target
// @access  Private
router.put('/target', updateStepTarget);

// @route   GET /api/steps/history
// @desc    Get step history
// @access  Private
router.get('/history', getStepHistory);

// @route   GET /api/steps/stats
// @desc    Get step statistics
// @access  Private
router.get('/stats', getStepStats);

module.exports = router;
