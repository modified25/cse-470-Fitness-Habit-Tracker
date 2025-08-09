const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const {
  getHabits,
  addHabit,
  deleteHabit,
  updateHabit
} = require('../controllers/habitController');

router.get('/', auth, getHabits);
router.post('/', auth, addHabit);
router.delete('/:id', auth, deleteHabit);
router.patch('/:id', auth, updateHabit);

module.exports = router;
