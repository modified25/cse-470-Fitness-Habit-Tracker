// backend/models/Water.js
const mongoose = require('mongoose');

const waterSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  goal: { type: Number, default: 2000 },        // stored in milliliters (ml)
  consumed: { type: Number, default: 0 },       // ml consumed today
  completionsCount: { type: Number, default: 0 },// how many days user completed goal
  lastUpdated: { type: Date, default: null },   // last time consumed was updated (used for daily reset)
  lastCompletedAt: { type: Date, default: null } // when they last completed a goal (to avoid double counting same day)
}, { timestamps: true });

module.exports = mongoose.model('Water', waterSchema);
