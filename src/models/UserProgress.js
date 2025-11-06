const mongoose = require('mongoose');

const userProgressSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Signs learned
  signsLearned: [{
    letter: String,
    firstLearnedAt: { type: Date, default: Date.now },
    practiceCount: { type: Number, default: 1 },
    averageAccuracy: { type: Number, default: 0 }
  }],
  
  // Quiz history
  quizHistory: [{
    quizId: String,
    score: Number,
    totalQuestions: Number,
    completedAt: { type: Date, default: Date.now },
    timeTaken: Number // in seconds
  }],
  
  // Streak tracking
  streak: {
    current: { type: Number, default: 0 },
    longest: { type: Number, default: 0 },
    lastActivityDate: Date
  },
  
  // Achievements
  achievements: [{
    badgeId: String,
    name: String,
    unlockedAt: { type: Date, default: Date.now }
  }],
  
  // Overall stats
  stats: {
    totalQuizzesTaken: { type: Number, default: 0 },
    totalSignsPracticed: { type: Number, default: 0 },
    averageQuizScore: { type: Number, default: 0 },
    totalTimeSpent: { type: Number, default: 0 } // in minutes
  },
  
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('UserProgress', userProgressSchema);
