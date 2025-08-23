const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const {
  getHabits,
  addHabit,
  deleteHabit,
  updateHabit,
  getHabitsByCategory,
  completeHabit,
  checkHabitCompletion,
  getHabitCompletions,
  getHabitProgress
} = require('../controllers/habitController');

router.get('/', auth, getHabits);
router.get('/by-category', auth, getHabitsByCategory);
router.get('/completions', auth, getHabitCompletions);
router.get('/progress', auth, getHabitProgress);
router.get('/:habitId/check-completion', auth, checkHabitCompletion);
router.post('/', auth, addHabit);
router.post('/:habitId/complete', auth, completeHabit);
router.delete('/:id', auth, deleteHabit);
router.patch('/:id', auth, updateHabit);

module.exports = router;
