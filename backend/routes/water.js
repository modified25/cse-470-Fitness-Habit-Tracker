// backend/routes/water.js
const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware'); // your existing middleware path
const waterController = require('../controllers/waterController');

router.get('/', auth, waterController.getWater);
router.post('/drink', auth, waterController.addDrink);
router.patch('/goal', auth, waterController.updateGoal);
router.post('/reset', auth, waterController.reset);

module.exports = router;
