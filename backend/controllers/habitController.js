const Habit = require('../models/Habit');
const HabitCompletion = require('../models/HabitCompletion');
const DailyGoals = require('../models/DailyGoals');
const SevenDayChallenge = require('../models/SevenDayChallenge');
const { checkHabitBadges } = require('./badgeController');

exports.getHabits = async (req, res) => {
  try {
    const { category } = req.query; // Extract category filter from query params
    
    let filter = { userId: req.user.id };
    
    // Add category filter if specified
    if (category && ['workout', 'nutrition', 'sleep'].includes(category.toLowerCase())) {
      filter.category = category.toLowerCase();
    }
    
    const habits = await Habit.find(filter);
    res.json(habits); // Even if empty, it's okay
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
exports.addHabit = async (req, res) => {
  try {
    //console.log("Decoded User:", req.user);
    //console.log("Request Body:", req.body);

    const { title, category, frequency, timesPerFrequency, daysOfWeek } = req.body;

    // Validate category
    if (!category || !['workout', 'nutrition', 'sleep'].includes(category.toLowerCase())) {
      return res.status(400).json({ message: 'Invalid category. Must be workout, nutrition, or sleep.' });
    }

    const habit = new Habit({
      userId: req.user.id,
      title,
      category: category.toLowerCase(),
      frequency,
      timesPerFrequency,
      daysOfWeek: frequency === 'weekly' ? daysOfWeek : [],
    });

    await habit.save();
    //console.log("Saved Habit:", habit);

    res.status(201).json(habit);
  } catch (error) {
    console.error("Error in addHabit:", error);
    res.status(500).json({ message: error.message });
  }
};


// PATCH /api/habits/:id
exports.updateHabit = async (req, res) => {
  try {
    const { title, category, frequency, timesPerFrequency, daysOfWeek } = req.body;

    // Validate category if provided
    if (category && !['workout', 'nutrition', 'sleep'].includes(category.toLowerCase())) {
      return res.status(400).json({ message: 'Invalid category. Must be workout, nutrition, or sleep.' });
    }

    const updateData = {
      title,
      frequency,
      timesPerFrequency,
      daysOfWeek: frequency === 'weekly' ? daysOfWeek : [],
    };

    // Only update category if provided
    if (category) {
      updateData.category = category.toLowerCase();
    }

    const habit = await Habit.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      updateData,
      { new: true }
    );

    if (!habit) return res.status(404).json({ message: 'Habit not found' });

    res.json(habit);
  } catch (error) {
    console.error('Update habit error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};


exports.deleteHabit = async (req, res) => {
  try {
    const habit = await Habit.findById(req.params.id);

    if (!habit) {
      return res.status(404).json({ message: 'Habit not found' });
    }

    // Optional: check if the user owns the habit
    if (habit.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized to delete this habit' });
    }

    await Habit.deleteOne({ _id: habit._id });

    res.status(200).json({ message: 'Habit deleted successfully' });
  } catch (err) {
    console.error('Error deleting habit:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get habits grouped by category
exports.getHabitsByCategory = async (req, res) => {
  try {
    const habits = await Habit.find({ userId: req.user.id });
    
    const categorizedHabits = {
      workout: habits.filter(habit => habit.category === 'workout'),
      nutrition: habits.filter(habit => habit.category === 'nutrition'),
      sleep: habits.filter(habit => habit.category === 'sleep')
    };
    
    // Add counts for each category
    const habitStats = {
      total: habits.length,
      workout: categorizedHabits.workout.length,
      nutrition: categorizedHabits.nutrition.length,
      sleep: categorizedHabits.sleep.length
    };
    
    res.json({
      habits: categorizedHabits,
      stats: habitStats
    });
  } catch (error) {
    console.error('Error getting habits by category:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Complete a habit
exports.completeHabit = async (req, res) => {
  try {
    const { habitId } = req.params;
    const { note } = req.body;
    const userId = req.user.id;
    
    // Find the habit
    const habit = await Habit.findOne({ _id: habitId, userId });
    if (!habit) {
      return res.status(404).json({ message: 'Habit not found' });
    }
    
    // Check if habit can be completed today
    const canComplete = await HabitCompletion.canCompleteToday(userId, habitId, habit);
    if (!canComplete.canComplete) {
      return res.status(400).json({ 
        message: 'Cannot complete habit today',
        reason: canComplete.reason 
      });
    }
    
    // Create completion record
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const completion = new HabitCompletion({
      userId,
      habitId,
      date: today,
      note: note || ''
    });
    
    // Calculate streak
    const streak = await HabitCompletion.calculateStreak(userId, habitId, habit);
    completion.streak = streak + 1; // Add 1 for current completion
    
    await completion.save();
    
    // Update daily goals if this is a major habit completion
    try {
      const dailyGoals = await DailyGoals.getOrCreateDailyGoals(userId, today);
      
      // For now, we'll track habit completions as a general metric
      // You can customize this based on specific habit types or importance
      if (!dailyGoals.goals.habitCompletion) {
        dailyGoals.goals.habitCompletion = {
          completed: false,
          completedAt: null,
          streak: 0,
          target: 3, // Complete 3 habits per day
          count: 0
        };
      }
      
      // Count today's habit completions
      const todayCompletions = await HabitCompletion.countDocuments({
        userId,
        date: today
      });
      
      dailyGoals.goals.habitCompletion.count = todayCompletions;
      
      if (todayCompletions >= dailyGoals.goals.habitCompletion.target && !dailyGoals.goals.habitCompletion.completed) {
        dailyGoals.goals.habitCompletion.completed = true;
        dailyGoals.goals.habitCompletion.completedAt = new Date();
        
        // Calculate habit completion streak
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayGoals = await DailyGoals.findOne({
          userId,
          date: {
            $gte: new Date(yesterday.setHours(0, 0, 0, 0)),
            $lt: new Date(yesterday.setHours(23, 59, 59, 999))
          }
        });
        
        let habitStreak = 1;
        if (yesterdayGoals && yesterdayGoals.goals.habitCompletion && yesterdayGoals.goals.habitCompletion.completed) {
          habitStreak = yesterdayGoals.goals.habitCompletion.streak + 1;
        }
        
        dailyGoals.goals.habitCompletion.streak = habitStreak;

        // Check and award habit badges
        try {
          // Get total habit completions for this user
          const totalHabits = await HabitCompletion.countDocuments({ userId });
          await checkHabitBadges(userId, totalHabits);
        } catch (badgeErr) {
          console.log('Error checking habit badges:', badgeErr);
        }
      }
      
      dailyGoals.updateCompletionStats();
      await dailyGoals.save();
      
      // Update 7-day challenge progress
      try {
        const activeChallenge = await SevenDayChallenge.getOrCreateActiveChallenge(userId);
        await activeChallenge.updateDailyProgress(dailyGoals);
      } catch (challengeErr) {
        console.log('Error updating 7-day challenge:', challengeErr);
      }
    } catch (goalErr) {
      console.log('Error updating daily goals:', goalErr);
      // Don't fail habit completion if goal update fails
    }
    
    // Get updated habit stats
    const habitStats = await HabitCompletion.getHabitStats(userId, habitId);
    
    res.json({
      message: 'Habit completed successfully!',
      completion: completion,
      streak: completion.streak,
      stats: habitStats,
      canCompleteAgain: false // Just completed, so can't complete again today
    });
    
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Habit already completed today' });
    }
    console.error('Error completing habit:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Check if habit can be completed
exports.checkHabitCompletion = async (req, res) => {
  try {
    const { habitId } = req.params;
    const userId = req.user.id;
    
    const habit = await Habit.findOne({ _id: habitId, userId });
    if (!habit) {
      return res.status(404).json({ message: 'Habit not found' });
    }
    
    const canComplete = await HabitCompletion.canCompleteToday(userId, habitId, habit);
    const habitStats = await HabitCompletion.getHabitStats(userId, habitId);
    
    res.json({
      canComplete: canComplete.canComplete,
      reason: canComplete.reason,
      stats: habitStats,
      habit: habit
    });
    
  } catch (error) {
    console.error('Error checking habit completion:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get habit completions for a specific date range
exports.getHabitCompletions = async (req, res) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate, habitId } = req.query;
    
    let filter = { userId };
    
    if (habitId) {
      filter.habitId = habitId;
    }
    
    if (startDate && endDate) {
      filter.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }
    
    const completions = await HabitCompletion.find(filter)
      .populate('habitId', 'title category frequency')
      .sort({ date: -1 });
    
    res.json(completions);
    
  } catch (error) {
    console.error('Error getting habit completions:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get habit progress for calendar
exports.getHabitProgress = async (req, res) => {
  try {
    const userId = req.user.id;
    const { year, month } = req.query;
    
    const targetYear = year ? parseInt(year) : new Date().getFullYear();
    const targetMonth = month ? parseInt(month) : new Date().getMonth() + 1;
    
    const startDate = new Date(targetYear, targetMonth - 1, 1);
    const endDate = new Date(targetYear, targetMonth, 0, 23, 59, 59);
    
    const completions = await HabitCompletion.find({
      userId,
      date: { $gte: startDate, $lte: endDate }
    }).populate('habitId', 'title category');
    
    // Group by date
    const dailyCompletions = {};
    const daysInMonth = new Date(targetYear, targetMonth, 0).getDate();
    
    for (let day = 1; day <= daysInMonth; day++) {
      dailyCompletions[day] = [];
    }
    
    completions.forEach(completion => {
      const day = new Date(completion.date).getDate();
      dailyCompletions[day].push({
        habitId: completion.habitId._id,
        habitTitle: completion.habitId.title,
        category: completion.habitId.category,
        completedAt: completion.completedAt,
        streak: completion.streak
      });
    });
    
    res.json({
      year: targetYear,
      month: targetMonth,
      dailyCompletions,
      totalCompletions: completions.length
    });
    
  } catch (error) {
    console.error('Error getting habit progress:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

