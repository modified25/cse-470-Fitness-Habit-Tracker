const User = require('../models/User');
const WeightHistory = require('../models/WeightHistory');
const DailyGoals = require('../models/DailyGoals');
const { checkLoginBadges } = require('./badgeController');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// Register controller
exports.register = async (req, res) => {
    const { username, email, password, phoneNumber, dateOfBirth, address, height, weight } = req.body;

    // Validate required fields
    if (!username || !email || !password || !phoneNumber || !dateOfBirth || !address || !height || !weight) {
        return res.status(400).json({ msg: 'All fields are required' });
    }

    try {
        // Check if user already exists
        const userExists = await User.findOne({ $or: [{ email }, { username }] });
        if (userExists) {
            return res.status(400).json({ msg: 'User with this email or username already exists' });
        }

        // Create new user
        const newUser = await User.create({
            username,
            email,
            password,
            phoneNumber,
            dateOfBirth: new Date(dateOfBirth),
            address,
            height: parseFloat(height),
            weight: parseFloat(weight)
        });

        // Ensure BMI is calculated correctly
        newUser.recalculateBMI();
        await newUser.save();

        // Create initial weight history record
        await WeightHistory.create({
            userId: newUser._id,
            weight: parseFloat(weight),
            bmi: newUser.bmi,
            bmiCategory: newUser.bmiCategory
        });

        res.status(201).json({ msg: 'User registered successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Login controller
exports.login = async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ msg: 'Email and password are required' });
    }

    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ msg: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ msg: 'Invalid credentials' });
        }

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
            expiresIn: '7d'
        });

        // Create or update daily goals entry for login
        try {
            const today = new Date();
            const dailyGoals = await DailyGoals.getOrCreateDailyGoals(user._id, today);
            
            if (!dailyGoals.goals.dailyLogin.completed) {
                // Complete login goal automatically
                const yesterday = new Date(today);
                yesterday.setDate(yesterday.getDate() - 1);
                const yesterdayGoals = await DailyGoals.findOne({
                    userId: user._id,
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

                // Check and award login badges
                try {
                    await checkLoginBadges(user._id, currentStreak);
                } catch (badgeErr) {
                    console.log('Error checking login badges:', badgeErr);
                }
            }
        } catch (goalErr) {
            console.log('Error updating daily goals:', goalErr);
            // Don't fail login if goal update fails
        }

        res.json({
            token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                phoneNumber: user.phoneNumber,
                dateOfBirth: user.dateOfBirth,
                address: user.address,
                height: user.height,
                weight: user.weight,
                bmi: user.bmi,
                bmiCategory: user.bmiCategory
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Get user profile
exports.getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        if (!user) {
            return res.status(404).json({ msg: 'User not found' });
        }

        res.json({
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                phoneNumber: user.phoneNumber,
                dateOfBirth: user.dateOfBirth,
                address: user.address,
                height: user.height,
                weight: user.weight,
                bmi: user.bmi,
                bmiCategory: user.bmiCategory,
                bmiTips: user.getBMITips(),
                bmiHealthRisks: user.getBMIHealthRisks(),
                idealWeightRange: user.getIdealWeightRange()
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Update user profile
exports.updateProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const updates = req.body;
        
        // Don't allow updating password through this endpoint
        delete updates.password;
        
        // Get current user data
        const currentUser = await User.findById(userId);
        if (!currentUser) {
            return res.status(404).json({ msg: 'User not found' });
        }

        // Check if weight is being updated
        const weightChanged = updates.weight && parseFloat(updates.weight) !== currentUser.weight;
        
        // Ensure numeric fields are properly converted
        if (updates.height) updates.height = parseFloat(updates.height);
        if (updates.weight) updates.weight = parseFloat(updates.weight);
        
        // Update user
        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { ...updates },
            { new: true, runValidators: true }
        ).select('-password');

        // Manually recalculate BMI to ensure it's correct
        if (updatedUser.height && updatedUser.weight) {
            updatedUser.recalculateBMI();
            await updatedUser.save();
        }

        // If weight changed, create new weight history record
        if (weightChanged) {
            await WeightHistory.create({
                userId: userId,
                weight: updatedUser.weight,
                bmi: updatedUser.bmi,
                bmiCategory: updatedUser.bmiCategory
            });
        }

        res.json({
            msg: 'Profile updated successfully',
            user: {
                id: updatedUser._id,
                username: updatedUser.username,
                email: updatedUser.email,
                phoneNumber: updatedUser.phoneNumber,
                dateOfBirth: updatedUser.dateOfBirth,
                address: updatedUser.address,
                height: updatedUser.height,
                weight: updatedUser.weight,
                bmi: updatedUser.bmi,
                bmiCategory: updatedUser.bmiCategory,
                bmiTips: updatedUser.getBMITips(),
                bmiHealthRisks: updatedUser.getBMIHealthRisks(),
                idealWeightRange: updatedUser.getIdealWeightRange()
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Get weight history
exports.getWeightHistory = async (req, res) => {
    try {
        const userId = req.user.id;
        const weightHistory = await WeightHistory.find({ userId })
            .sort({ recordedAt: -1 })
            .limit(50); // Last 50 records

        res.json({ weightHistory });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Change password
exports.changePassword = async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        return res.status(400).json({ msg: 'Current password and new password are required' });
    }

    try {
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ msg: 'User not found' });
        }

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(400).json({ msg: 'Current password is incorrect' });
        }

        user.password = newPassword;
        await user.save();

        res.json({ msg: 'Password changed successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Get monthly progress data
exports.getMonthlyProgress = async (req, res) => {
    try {
        const userId = req.user.id;
        const { year, month } = req.query;
        
        const targetYear = year ? parseInt(year) : new Date().getFullYear();
        const targetMonth = month ? parseInt(month) : new Date().getMonth() + 1;
        
        // Use the daily goals API instead of individual queries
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
        console.error('Error getting monthly progress:', err);
        res.status(500).json({ error: err.message });
    }
};

// Test endpoint to simulate completing today's goals
exports.completeTestGoals = async (req, res) => {
    try {
        const userId = req.user.id;
        const today = new Date();
        const dateKey = today.toISOString().split('T')[0];
        
        // Create water record for today
        const Water = require('../models/Water');
        const existingWater = await Water.findOne({ userId, date: today });
        if (!existingWater) {
            await Water.create({
                userId,
                amount: 2500, // Above 2000ml goal
                date: today
            });
            console.log('Created test water record for today');
        }
        
        // Create step record for today
        const Step = require('../models/Step');
        const existingSteps = await Step.findOne({ userId, date: today });
        if (!existingSteps) {
            await Step.create({
                userId,
                steps: 12000, // Above 10000 goal
                target: 10000,
                date: today
            });
            console.log('Created test step record for today');
        }
        
        // Update user stats with today's login
        const UserStats = require('../models/UserStats');
        let userStats = await UserStats.findOne({ userId });
        if (!userStats) {
            userStats = new UserStats({ userId });
        }
        
        if (!userStats.loginDates.some(date => 
            new Date(date).toDateString() === today.toDateString()
        )) {
            userStats.loginDates.push(today);
            userStats.totalLoginDays += 1;
            userStats.lastLoginDate = today;
            await userStats.save();
            console.log('Updated login stats for today');
        }
        
        res.json({ msg: 'Test goals completed for today!' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
