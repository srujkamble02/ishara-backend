const express = require('express');
const router = express.Router();
const progressController = require('../controllers/progressController');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/', authMiddleware, progressController.getProgress);
router.post('/quiz', authMiddleware, progressController.updateQuizResult);
router.post('/learn-sign', authMiddleware, progressController.learnSign);
router.get('/leaderboard', progressController.getLeaderboard);

module.exports = router;
