const mongoose = require('mongoose');

// Members whose XP the bot owner (loofary) has locked: server admins can't take or reset it.
// Global, not per-server — protection follows the person into every server the bot is in.
const XpProtectionSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true, index: true },
  protectedBy: { type: String, default: null }, // who turned it on (always the bot owner)
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('XpProtection', XpProtectionSchema);
