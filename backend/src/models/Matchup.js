const mongoose = require("mongoose");

// One head-to-head game inside ONE sport's league. Each sport has its
// own schedule, standings, and playoffs, so a matchup only ever holds
// a single sport's score.
const MatchupSchema = new mongoose.Schema({
    sport: {
        type: String,
        enum: ["NFL", "NBA", "MLB", "NHL"],
        required: true,
    },

    // Which season of that sport, e.g. "NFL-2026" (see leagueConfig.js)
    sportSeason: { type: String, required: true },

    // That sport's own week number, starting at 1
    week: { type: Number, required: true, min: 1 },

    homeTeam: { type: mongoose.Schema.Types.ObjectId, ref: "Team", required: true },
    awayTeam: { type: mongoose.Schema.Types.ObjectId, ref: "Team", required: true },

    homeScore: { type: Number, default: 0 },
    awayScore: { type: Number, default: 0 },

    // Only scored matchups count toward standings, so an unplayed
    // 0-0 game is never mistaken for a tie
    isFinal: { type: Boolean, default: false },

    isPlayoff: { type: Boolean, default: false },
    playoffRound: { type: Number, default: null },

    league: { type: mongoose.Schema.Types.ObjectId, ref: "League", default: null },
});

MatchupSchema.index({ league: 1, sport: 1, sportSeason: 1, week: 1 });

module.exports = mongoose.model("Matchup", MatchupSchema);