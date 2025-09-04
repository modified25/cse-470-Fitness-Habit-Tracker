const express = require('express');
const router = express.Router();
const badgeController = require('../controllers/badgeController');
const authMiddleware = require('../middleware/authMiddleware');

// Get user's badges
router.get('/', authMiddleware, badgeController.getUserBadges);

// Get available badges
router.get('/available', authMiddleware, badgeController.getAvailableBadges);

// Get badge statistics
router.get('/stats', authMiddleware, badgeController.getBadgeStats);

// Get recent badges
router.get('/recent', authMiddleware, badgeController.getRecentBadges);

// Award badge (admin function)
router.post('/award', authMiddleware, badgeController.awardBadge);

module.exports = router;
