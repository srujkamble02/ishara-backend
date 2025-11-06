const UserProgress = require('../models/UserProgress');

// Get user progress
exports.getProgress = async (req, res) => {
  try {
    const userId = req.user.id;
    
    let progress = await UserProgress.findOne({ userId });
    
    if (!progress) {
      progress = new UserProgress({ userId });
      await progress.save();
    }
    
    res.json({ progress });
  } catch (error) {
    console.error('Get progress error:', error);
    res.status(500).json({ error: 'Failed to fetch progress' });
  }
};

// Update quiz result
exports.updateQuizResult = async (req, res) => {
  try {
    const userId = req.user.id;
    const { score, totalQuestions, timeTaken } = req.body;
    
    let progress = await UserProgress.findOne({ userId });
    
    if (!progress) {
      progress = new UserProgress({ userId });
    }
    
    // Add quiz to history
    progress.quizHistory.push({
      quizId: `quiz_${Date.now()}`,
      score,
      totalQuestions,
      timeTaken
    });
    
    // Update stats
    progress.stats.totalQuizzesTaken += 1;
    const allScores = progress.quizHistory.map(q => (q.score / q.totalQuestions) * 100);
    progress.stats.averageQuizScore = allScores.reduce((a, b) => a + b, 0) / allScores.length;
    
    // Update streak
    const today = new Date().setHours(0, 0, 0, 0);
    const lastActivity = progress.streak.lastActivityDate 
      ? new Date(progress.streak.lastActivityDate).setHours(0, 0, 0, 0)
      : null;
    
    if (!lastActivity || today > lastActivity) {
      const dayDiff = lastActivity ? (today - lastActivity) / (1000 * 60 * 60 * 24) : 1;
      
      if (dayDiff === 1) {
        progress.streak.current += 1;
      } else if (dayDiff > 1) {
        progress.streak.current = 1;
      }
      
      if (progress.streak.current > progress.streak.longest) {
        progress.streak.longest = progress.streak.current;
      }
      
      progress.streak.lastActivityDate = new Date();
    }
    
    // Check for achievements
    checkAchievements(progress);
    
    progress.updatedAt = new Date();
    await progress.save();
    
    res.json({ 
      message: 'Progress updated',
      progress,
      newAchievements: progress.achievements.filter(a => 
        new Date(a.unlockedAt).getTime() > Date.now() - 5000
      )
    });
  } catch (error) {
    console.error('Update quiz error:', error);
    res.status(500).json({ error: 'Failed to update progress' });
  }
};

// Mark sign as learned
exports.learnSign = async (req, res) => {
  try {
    const userId = req.user.id;
    const { letter, accuracy } = req.body;
    
    let progress = await UserProgress.findOne({ userId });
    
    if (!progress) {
      progress = new UserProgress({ userId });
    }
    
    const existingSign = progress.signsLearned.find(s => s.letter === letter);
    
    if (existingSign) {
      existingSign.practiceCount += 1;
      existingSign.averageAccuracy = 
        (existingSign.averageAccuracy * (existingSign.practiceCount - 1) + accuracy) / 
        existingSign.practiceCount;
    } else {
      progress.signsLearned.push({
        letter,
        averageAccuracy: accuracy
      });
    }
    
    progress.stats.totalSignsPracticed += 1;
    progress.updatedAt = new Date();
    
    await progress.save();
    
    res.json({ message: 'Sign progress updated', progress });
  } catch (error) {
    console.error('Learn sign error:', error);
    res.status(500).json({ error: 'Failed to update sign progress' });
  }
};

// Get leaderboard
exports.getLeaderboard = async (req, res) => {
  try {
    const topUsers = await UserProgress.find()
      .sort({ 'stats.averageQuizScore': -1 })
      .limit(10)
      .populate('userId', 'username');
    
    const leaderboard = topUsers.map((p, index) => ({
      rank: index + 1,
      username: p.userId?.username || 'Anonymous',
      averageScore: p.stats.averageQuizScore.toFixed(1),
      quizzesTaken: p.stats.totalQuizzesTaken,
      streak: p.streak.current
    }));
    
    res.json({ leaderboard });
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
};

// Helper function to check achievements
function checkAchievements(progress) {
  const achievements = [
    {
      badgeId: 'first_quiz',
      name: 'Quiz Starter',
      condition: () => progress.stats.totalQuizzesTaken === 1
    },
    {
      badgeId: 'quiz_master',
      name: 'Quiz Master',
      condition: () => progress.stats.totalQuizzesTaken >= 10
    },
    {
      badgeId: 'perfect_score',
      name: 'Perfect Score',
      condition: () => progress.quizHistory.some(q => q.score === q.totalQuestions)
    },
    {
      badgeId: 'week_streak',
      name: '7 Day Streak',
      condition: () => progress.streak.current >= 7
    },
    {
      badgeId: 'alphabet_master',
      name: 'Alphabet Master',
      condition: () => progress.signsLearned.length >= 26
    },
    {
      badgeId: 'high_scorer',
      name: 'High Scorer',
      condition: () => progress.stats.averageQuizScore >= 90
    }
  ];
  
  achievements.forEach(ach => {
    const alreadyUnlocked = progress.achievements.some(a => a.badgeId === ach.badgeId);
    if (!alreadyUnlocked && ach.condition()) {
      progress.achievements.push({
        badgeId: ach.badgeId,
        name: ach.name
      });
    }
  });
}

module.exports = exports;
