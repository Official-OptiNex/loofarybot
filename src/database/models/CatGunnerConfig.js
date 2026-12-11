const mongoose = require('mongoose');

// Cat Gunner leaderboards — one config per server (set up by the bot owner). Holds the PlayFab login
// (password encrypted via secretBox), the category/channel names, per-board appearance, and runtime
// bookkeeping for the 2-hour refresh cycle. See cogs/modules/catGunner.js.
const CatGunnerConfigSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true, unique: true, index: true },
    enabled: { type: Boolean, default: false },
    // PlayFab credentials (the game account). email is plain; password is a sealed blob from secretBox.
    email: { type: String, default: null },
    password: { type: mongoose.Schema.Types.Mixed, default: null, select: false },
    // Discord layout.
    categoryName: { type: String, default: '🏆 Cat Gunner Leaderboards' },
    categoryId: { type: String, default: null },
    // Per-language channel name + created channel id. Keys: en / kr / jp.
    channels: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({ en: { name: 'english', id: null }, kr: { name: 'korean', id: null }, jp: { name: 'japanese', id: null } })
    },
    // Per game-mode appearance overrides ({ stage|boss|hunt|raid: { title, emoji, color } }); defaults live in the module.
    boards: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    // Runtime: when the next full refresh cycle should start.
    nextRunAt: { type: Number, default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.model('CatGunnerConfig', CatGunnerConfigSchema);
