const DailyGoals = require('../models/DailyGoals');
const UserStats = require('../models/UserStats');
const Water = require('../models/Water');
const Step = require('../models/Step');
const SevenDayChallenge = require('../models/SevenDayChallenge');

// Complete daily login goal
exports.completeLoginGoal = async (req, res) => {
    try {
        const userId = req.user.id;
        const today = new Date();
        
        const dailyGoals = await DailyGoals.getOrCreateDailyGoals(userId, today);
        
        if (!dailyGoals.goals.dailyLogin.completed) {
            // Get previous day to calculate streak
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayGoals = await DailyGoals.findOne({
                userId,
                date: {
                    $gte: new Date(yesterday.setHours(0, 0, 0, 0)),
                    $lt: new Date(yesterday.setHours(23, 59, 59, 999))
                }
            });
            
            let currentStreak = 1;
            if (yesterdayGoals && yesterdayGoals.goals.dailyLogin.completed) {
                currentStreak = yesterdayGoals.goals.dailyLogin.streak + 1;
            }
            
            dailyGoals.goals.dailyLogin.completed = true;
            dailyGoals.goals.dailyLogin.completedAt = new Date();
            dailyGoals.goals.dailyLogin.streak = currentStreak;
            
            dailyGoals.updateCompletionStats();
            await dailyGoals.save();
            
            // Update UserStats
            let userStats = await UserStats.findOne({ userId });
            if (!userStats) {
                userStats = new UserStats({ userId });
            }
            
            // Add today to login dates if not already present
            const todayString = today.toDateString();
            if (!userStats.loginDates.some(date => new Date(date).toDateString() === todayString)) {
                userStats.loginDates.push(today);
                userStats.totalLoginDays += 1;
                userStats.lastLoginDate = today;
                
                // Calculate current streak
                userStats.currentStreak = currentStreak;
                
                // Update longest streak if current is longer
                if (currentStreak > userStats.longestStreak) {
                    userStats.longestStreak = currentStreak;
                }
                
                await userStats.save();
            }
        }
        
        // Update 7-day challenge progress
        await updateSevenDayChallenge(userId);
        
        res.json({
            message: 'Login goal completed!',
            streak: dailyGoals.goals.dailyLogin.streak,
            totalGoalsCompleted: dailyGoals.totalGoalsCompleted
        });
        
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Complete water intake goal
exports.completeWaterGoal = async (req, res) => {
    try {
        const userId = req.user.id;
        const { amount } = req.body; // Water amount to add
        const today = new Date();
        
        const dailyGoals = await DailyGoals.getOrCreateDailyGoals(userId, today);
        
        // Update or create water record
        let waterRecord = await Water.findOne({
            userId,
            date: {
                $gte: new Date(today.setHours(0, 0, 0, 0)),
                $lt: new Date(today.setHours(23, 59, 59, 999))
            }
        });
        
        if (!waterRecord) {
            waterRecord = new Water({
                userId,
                amount: amount || 0,
                date: today
            });
        } else {
            waterRecord.amount += (amount || 0);
        }
        
        await waterRecord.save();
        
        // Check if goal is completed
        const target = dailyGoals.goals.waterIntake.target;
        const wasCompleted = dailyGoals.goals.waterIntake.completed;
        
        if (waterRecord.amount >= target && !wasCompleted) {
            // Calculate streak
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayGoals = await DailyGoals.findOne({
                userId,
                date: {
                    $gte: new Date(yesterday.setHours(0, 0, 0, 0)),
                    $lt: new Date(yesterday.setHours(23, 59, 59, 999))
                }
            });
            
            let currentStreak = 1;
            if (yesterdayGoals && yesterdayGoals.goals.waterIntake.completed) {
                currentStreak = yesterdayGoals.goals.waterIntake.streak + 1;
            }
            
            dailyGoals.goals.waterIntake.completed = true;
            dailyGoals.goals.waterIntake.completedAt = new Date();
            dailyGoals.goals.waterIntake.streak = currentStreak;
        }
        
        dailyGoals.goals.waterIntake.amount = waterRecord.amount;
        dailyGoals.updateCompletionStats();
        await dailyGoals.save();
        
        // Update 7-day challenge progress
        await updateSevenDayChallenge(userId);
        
        res.json({
            message: waterRecord.amount >= target ? 'Water goal completed!' : 'Water logged',
            currentAmount: waterRecord.amount,
            target: target,
            completed: dailyGoals.goals.waterIntake.completed,
            streak: dailyGoals.goals.waterIntake.streak,
            totalGoalsCompleted: dailyGoals.totalGoalsCompleted
        });
        
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Complete step count goal
exports.completeStepGoal = async (req, res) => {
    try {
        const userId = req.user.id;
        const { steps } = req.body; // Steps to add
        const today = new Date();
        
        const dailyGoals = await DailyGoals.getOrCreateDailyGoals(userId, today);
        
        // Update or create step record
        let stepRecord = await Step.findOne({
            userId,
            date: {
                $gte: new Date(today.setHours(0, 0, 0, 0)),
                $lt: new Date(today.setHours(23, 59, 59, 999))
            }
        });
        
        if (!stepRecord) {
            stepRecord = new Step({
                userId,
                steps: steps || 0,
                target: dailyGoals.goals.stepCount.target,
                date: today
            });
        } else {
            stepRecord.steps += (steps || 0);
        }
        
        await stepRecord.save();
        
        // Check if goal is completed
        const target = dailyGoals.goals.stepCount.target;
        const wasCompleted = dailyGoals.goals.stepCount.completed;
        
        if (stepRecord.steps >= target && !wasCompleted) {
            // Calculate streak
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayGoals = await DailyGoals.findOne({
                userId,
                date: {
                    $gte: new Date(yesterday.setHours(0, 0, 0, 0)),
                    $lt: new Date(yesterday.setHours(23, 59, 59, 999))
                }
            });
            
            let currentStreak = 1;
            if (yesterdayGoals && yesterdayGoals.goals.stepCount.completed) {
                currentStreak = yesterdayGoals.goals.stepCount.streak + 1;
            }
            
            dailyGoals.goals.stepCount.completed = true;
            dailyGoals.goals.stepCount.completedAt = new Date();
            dailyGoals.goals.stepCount.streak = currentStreak;
        }
        
        dailyGoals.goals.stepCount.steps = stepRecord.steps;
        dailyGoals.updateCompletionStats();
        await dailyGoals.save();
        
        // Update 7-day challenge progress
        await updateSevenDayChallenge(userId);
        
        res.json({
            message: stepRecord.steps >= target ? 'Step goal completed!' : 'Steps logged',
            currentSteps: stepRecord.steps,
            target: target,
            completed: dailyGoals.goals.stepCount.completed,
            streak: dailyGoals.goals.stepCount.streak,
            totalGoalsCompleted: dailyGoals.totalGoalsCompleted
        });
        
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Get daily goals progress
exports.getDailyGoals = async (req, res) => {
    try {
        const userId = req.user.id;
        const { date } = req.query;
        const targetDate = date ? new Date(date) : new Date();
        
        const dailyGoals = await DailyGoals.getOrCreateDailyGoals(userId, targetDate);
        
        res.json({
            date: dailyGoals.date,
            goals: dailyGoals.goals,
            totalGoalsCompleted: dailyGoals.totalGoalsCompleted,
            completionPercentage: dailyGoals.completionPercentage
        });
        
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Get monthly goals progress for calendar
exports.getMonthlyGoalsProgress = async (req, res) => {
    try {
        const userId = req.user.id;
        const { year, month } = req.query;
        
        const targetYear = year ? parseInt(year) : new Date().getFullYear();
        const targetMonth = month ? parseInt(month) : new Date().getMonth() + 1;
        
        const startDate = new Date(targetYear, targetMonth - 1, 1);
        const endDate = new Date(targetYear, targetMonth, 0, 23, 59, 59);
        
        const monthlyGoals = await DailyGoals.find({
            userId,
            date: { $gte: startDate, $lte: endDate }
        }).sort({ date: 1 });
        
        // Create a map for easy access
        const dailyProgress = {};
        const daysInMonth = new Date(targetYear, targetMonth, 0).getDate();
        
        for (let day = 1; day <= daysInMonth; day++) {
            const dayGoals = monthlyGoals.find(goal => 
                new Date(goal.date).getDate() === day
            );
            
            if (dayGoals) {
                dailyProgress[day] = {
                    date: dayGoals.date,
                    goals: dayGoals.goals,
                    totalGoalsCompleted: dayGoals.totalGoalsCompleted,
                    completionPercentage: dayGoals.completionPercentage,
                    hasLogin: dayGoals.goals.dailyLogin.completed,
                    waterGoalMet: dayGoals.goals.waterIntake.completed,
                    stepGoalMet: dayGoals.goals.stepCount.completed
                };
            } else {
                dailyProgress[day] = {
                    date: new Date(targetYear, targetMonth - 1, day),
                    goals: {
                        dailyLogin: { completed: false, streak: 0 },
                        waterIntake: { completed: false, streak: 0 },
                        stepCount: { completed: false, streak: 0 }
                    },
                    totalGoalsCompleted: 0,
                    completionPercentage: 0,
                    hasLogin: false,
                    waterGoalMet: false,
                    stepGoalMet: false
                };
            }
        }
        
        // Calculate monthly stats
        const monthlyStats = {
            totalLoginDays: monthlyGoals.filter(g => g.goals.dailyLogin.completed).length,
            totalWaterGoals: monthlyGoals.filter(g => g.goals.waterIntake.completed).length,
            totalStepGoals: monthlyGoals.filter(g => g.goals.stepCount.completed).length,
            perfectDays: monthlyGoals.filter(g => g.totalGoalsCompleted === 3).length,
            averageCompletion: monthlyGoals.length > 0 
                ? Math.round(monthlyGoals.reduce((sum, g) => sum + g.completionPercentage, 0) / monthlyGoals.length)
                : 0
        };
        
        res.json({
            year: targetYear,
            month: targetMonth,
            dailyProgress,
            monthlyStats
        });
        
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Helper function to update 7-day challenge progress
const updateSevenDayChallenge = async (userId) => {
    try {
        const today = new Date();
        const dailyGoals = await DailyGoals.findOne({
            userId,
            date: {
                $gte: new Date(today.setHours(0, 0, 0, 0)),
                $lt: new Date(today.setHours(23, 59, 59, 999))
            }
        });
        
        if (dailyGoals && dailyGoals.totalGoalsCompleted >= 4) {
            // All 4 main goals completed, update challenge
            const activeChallenge = await SevenDayChallenge.getOrCreateActiveChallenge(userId);
            await activeChallenge.updateDailyProgress(dailyGoals);
        }
    } catch (err) {
        console.log('Error updating 7-day challenge:', err);
        // Don't fail the main operation if challenge update fails
    }
};

// Export updateSevenDayChallenge for use in other controllers
exports.updateSevenDayChallenge = updateSevenDayChallenge;


