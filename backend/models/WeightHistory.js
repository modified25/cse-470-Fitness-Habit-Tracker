const mongoose = require('mongoose');

const weightHistorySchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    weight: {
        type: Number,
        required: true,
        min: 20,
        max: 500
    },
    bmi: {
        type: Number,
        required: true
    },
    bmiCategory: {
        type: String,
        enum: ['Severely Underweight', 'Underweight', 'Normal weight', 'Overweight', 'Obese Class I', 'Obese Class II', 'Obese Class III'],
        required: true
    },
    recordedAt: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });

// Index for efficient queries
weightHistorySchema.index({ userId: 1, recordedAt: -1 });

module.exports = mongoose.model('WeightHistory', weightHistorySchema);
