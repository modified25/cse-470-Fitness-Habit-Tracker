const mongoose = require('mongoose');

const dailyGoalsSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    date: {
        type: Date,
        required: true
    },
    goals: {
        dailyLogin: {
            completed: { type: Boolean, default: false },
            completedAt: { type: Date, default: null },
            streak: { type: Number, default: 0 }
        },
        waterIntake: {
            completed: { type: Boolean, default: false },
            completedAt: { type: Date, default: null },
            amount: { type: Number, default: 0 }, // Amount consumed in ml
            target: { type: Number, default: 2000 }, // Target in ml
            streak: { type: Number, default: 0 }
        },
        stepCount: {
            completed: { type: Boolean, default: false },
            completedAt: { type: Date, default: null },
            steps: { type: Number, default: 0 },
            target: { type: Number, default: 10000 },
            streak: { type: Number, default: 0 }
        },
        habitCompletion: {
            completed: { type: Boolean, default: false },
            completedAt: { type: Date, default: null },
            count: { type: Number, default: 0 }, // Number of habits completed
            target: { type: Number, default: 3 }, // Target habits per day
            streak: { type: Number, default: 0 }
        }
    },
    totalGoalsCompleted: {
        type: Number,
        default: 0
    },
    completionPercentage: {
        type: Number,
        default: 0
    }
}, { timestamps: true });

// Create compound index for efficient queries
dailyGoalsSchema.index({ userId: 1, date: 1 }, { unique: true });

// Method to calculate completion stats
dailyGoalsSchema.methods.updateCompletionStats = function() {
    const goals = this.goals;
    let completed = 0;
    const totalGoals = 4; // dailyLogin, waterIntake, stepCount, habitCompletion
    
    if (goals.dailyLogin.completed) completed++;
    if (goals.waterIntake.completed) completed++;
    if (goals.stepCount.completed) completed++;
    if (goals.habitCompletion.completed) completed++;
    
    this.totalGoalsCompleted = completed;
    this.completionPercentage = Math.round((completed / totalGoals) * 100);
    
    return {
        totalGoalsCompleted: completed,
        completionPercentage: this.completionPercentage
    };
};

// Static method to get or create daily goals for a user
dailyGoalsSchema.statics.getOrCreateDailyGoals = async function(userId, date) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    
    let dailyGoals = await this.findOne({ 
        userId, 
        date: {
            $gte: startOfDay,
            $lt: new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000)
        }
    });
    
    if (!dailyGoals) {
        dailyGoals = new this({
            userId,
            date: startOfDay,
            goals: {
                dailyLogin: { completed: false, streak: 0 },
                waterIntake: { completed: false, streak: 0, target: 2000 },
                stepCount: { completed: false, streak: 0, target: 10000 }
            }
        });
        await dailyGoals.save();
    }
    
    return dailyGoals;
};

module.exports = mongoose.model('DailyGoals', dailyGoalsSchema);
