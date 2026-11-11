const mongoose = require("mongoose");

// Right now leagues use the same rules. League specific settings added later
const LeagueSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
    },
    // Adds createdAt and updatedAt
    { timestamps: true }
);

module.exports = mongoose.model("League", LeagueSchema);