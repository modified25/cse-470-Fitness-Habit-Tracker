const express = require('express');
const router = express.Router();
const { 
    register, 
    login, 
    getProfile, 
    updateProfile, 
    getWeightHistory, 
    changePassword,
    getMonthlyProgress,
    completeTestGoals
} = require('../controllers/userController');
const authMiddleware = require('../middleware/authMiddleware');

// Public routes
router.post('/register', register);
router.post('/login', login);

// Protected routes
router.get('/profile', authMiddleware, getProfile);
router.put('/profile', authMiddleware, updateProfile);
router.get('/weight-history', authMiddleware, getWeightHistory);
router.put('/change-password', authMiddleware, changePassword);
router.get('/monthly-progress', authMiddleware, getMonthlyProgress);
router.post('/complete-test-goals', authMiddleware, completeTestGoals);

module.exports = router;
