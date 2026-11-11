const mongoose = require("mongoose");

// Identifier for fantasy players so ownership is per league basis
// Players have to be able to be owned across multiple leagues
const RosterSpotSchema = new mongoose.Schema(
    {
        league: { type: mongoose.Schema.Types.ObjectId, ref: "League", required: true },
        team: { type: mongoose.Schema.Types.ObjectId, ref: "Team", required: true },
        player: { type: mongoose.Schema.Types.ObjectId, ref: "Player", required: true },
    },
    { timestamps: true }
);

// A player can only be on one team per league
RosterSpotSchema.index({ league: 1, player: 1 }, { unique: true });

// Fast lookups of a team's roster
RosterSpotSchema.index({ league: 1, team: 1 });

module.exports = mongoose.model("RosterSpot", RosterSpotSchema);