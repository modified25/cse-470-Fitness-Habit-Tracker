const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const {
  getUserStats,
  checkIn,
  getLoginHistory,
  resetStreak
} = require('../controllers/userStatsController');

// All routes require authentication
router.use(authMiddleware);

// Get user login stats
router.get('/stats', getUserStats);

// Manual check-in
router.post('/checkin', checkIn);

// Get login history
router.get('/history', getLoginHistory);

// Reset streak (for testing/admin)
router.delete('/reset', resetStreak);

module.exports = router;
