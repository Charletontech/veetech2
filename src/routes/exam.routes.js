const express = require('express');
const router = express.Router();
const examController = require('../controllers/examController');
const { protect, authorize } = require('../middleware/auth');

router.get('/leaderboard', examController.getLeaderboard);

router.use(protect);
router.use(authorize('student'));

router.get('/config', examController.getExamConfig);
router.post('/start', examController.startExam);
router.post('/submit', examController.submitExam);
router.get('/results/:id', examController.getResult);
router.get('/history', examController.getHistory);

module.exports = router;
