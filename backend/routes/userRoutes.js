const express = require('express');
const router = express.Router();
const { register, login } = require('../controllers/userController');

router.post('/register', register);
router.post('/login', login);
//router.post('/dashboard',dashboard);
module.exports = router;
