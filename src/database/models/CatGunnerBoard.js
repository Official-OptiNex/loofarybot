const mongoose = require('mongoose');

// A snapshot of one leaderboard message: which Discord message shows it, and the top-100 entries behind
// it, so the pagination buttons can flip pages without calling PlayFab again. Refreshed every cycle.
const CatGunnerBoardSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true, index: true },
    lang: { type: String, required: true }, // en / kr / jp
    mode: { type: String, required: true }, // stage / boss / hunt / raid
    channelId: { type: String, default: null },
    messageId: { type: String, default: null },
    statistic: { type: String, default: null },
    version: { type: Number, default: null },
    fetchedAt: { type: Date, default: null },
    nextAt: { type: Number, default: null }, // unix seconds of this board's next refresh (for the live countdown)
    entries: {
      type: [new mongoose.Schema({ rank: Number, name: String, score: Number, stage: String }, { _id: false })],
      default: []
    }
  },
  { timestamps: true }
);

CatGunnerBoardSchema.index({ guildId: 1, lang: 1, mode: 1 }, { unique: true });

module.exports = mongoose.model('CatGunnerBoard', CatGunnerBoardSchema);
