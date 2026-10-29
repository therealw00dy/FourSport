const mongoose = require("mongoose");

// One player's stats and fantasy points for one week of their sport's
// season.
const PlayerScoreSchema = new mongoose.Schema({
    player: { type: mongoose.Schema.Types.ObjectId, ref: "Player", required: true },

    // Stored here too so queries don't need a join back to Player
    sport: {
        type: String,
        enum: ["NFL", "NBA", "MLB", "NHL"],
        required: true,
    },

    // e.g. "NFL-2026" - must match the label in leagueConfig.js
    sportSeason: { type: String, required: true },

    // That sport's own week number, starting at 1 (NOT a shared
    // calendar week across sports)
    week: { type: Number, required: true, min: 1 },

    // Raw stat line, shape differs by sport
    rawStats: { type: mongoose.Schema.Types.Mixed, default: {} },

    // Computed with services/scoring.js when the stats are saved
    fantasyPoints: { type: Number, default: 0 },
});

// One score per player per week of a sport season
PlayerScoreSchema.index({ player: 1, sportSeason: 1, week: 1 }, { unique: true });

module.exports = mongoose.model("PlayerScore", PlayerScoreSchema);