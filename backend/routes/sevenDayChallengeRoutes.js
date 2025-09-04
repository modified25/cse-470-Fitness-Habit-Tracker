const express = require('express');
const router = express.Router();
const sevenDayChallengeController = require('../controllers/sevenDayChallengeController');
const authMiddleware = require('../middleware/authMiddleware');

// All routes require authentication
router.use(authMiddleware);

// Get current active challenge
router.get('/current', sevenDayChallengeController.getCurrentChallenge);

// Update challenge progress
router.post('/update-progress', sevenDayChallengeController.updateChallengeProgress);

// Start a new challenge
router.post('/start-new', sevenDayChallengeController.startNewChallenge);

// Get challenge history
router.get('/history', sevenDayChallengeController.getChallengeHistory);

// Get challenge statistics
router.get('/stats', sevenDayChallengeController.getChallengeStats);

// Get specific challenge details
router.get('/:challengeId', sevenDayChallengeController.getChallengeDetails);

module.exports = router;
