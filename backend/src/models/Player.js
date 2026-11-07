const mongoose = require("mongoose");

const PlayerSchema = new mongoose.Schema({
    name: { type: String, required: true },

    // Player sport designation
    // What sport the player belongs to so they can get the proper data

    sport: {
        type: String,
        enum: ["NFL", "NBA", "MLB", "NHL"],
        required: true,
    },

    // Player positions
    // Overlapping position identifiers can cause issues, sport needs included as well
    position: { type: String, required: true },

    // Every position this player can fill
    positions: { type: [String], default: [] },

    // False when and importer no longer finds this player (retired, cut)
    active: { type: Boolean, default: true },

    // Player real team for display
    realTeam: { type: String },

    // External ID for API
    externalId: { type: String, index: true},

    // Fantasy owner
    fantasyTeam: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Team",
        default: null,
    },
});

PlayerSchema.index ({ sport: 1, externalId: 1 });
module.exports = mongoose.model("Player", PlayerSchema);