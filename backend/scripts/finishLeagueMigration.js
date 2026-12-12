// One-time cleanup that finishes the move to multiple leagues.
//
// Since phase 3, roster ownership lives only in RosterSpot, so the old
// Player.fantasyTeam field is out of date and no longer read anywhere.
// This script:
//   1. Checks every Team and Matchup belongs to a league (the models now
//      require it). If any don't, it stops without changing anything.
//   2. Removes fantasyTeam from every player.
//
// Safe to run more than once. Run from backend/:
//   node scripts/finishLeagueMigration.js
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../src/db");

const Team = require("../src/models/Team");
const Matchup = require("../src/models/Matchup");
const Player = require("../src/models/Player");
const RosterSpot = require("../src/models/RosterSpot");

// Missing, or explicitly null
const NO_LEAGUE = { $or: [{ league: { $exists: false } }, { league: null }] };

async function main() {
    await connectDB();

    // 1. Everything has a league?
    // .collection skips Mongoose and talks to MongoDB directly, so these
    // counts see documents exactly as they're stored
    const teamsWithout = await Team.collection.countDocuments(NO_LEAGUE);
    const matchupsWithout = await Matchup.collection.countDocuments(NO_LEAGUE);

    if (teamsWithout > 0 || matchupsWithout > 0) {
        console.log(`Found ${teamsWithout} teams and ${matchupsWithout} matchups with no league.`);
        console.log("Nothing was changed. Assign them to a league (or delete them) and run this again.");
        return;
    }
    console.log("Every team and matchup belongs to a league.");

    // 2. Remove the old field. This also goes through .collection, because
    // fantasyTeam isn't in the Player schema anymore and Mongoose would
    // silently drop an update to a field it doesn't know about.
    const result = await Player.collection.updateMany(
        { fantasyTeam: { $exists: true } },
        { $unset: { fantasyTeam: "" } }
    );
    console.log(`Removed fantasyTeam from ${result.modifiedCount} players.`);

    const spots = await RosterSpot.countDocuments();
    console.log(`Rosters are unchanged: ${spots} roster spots across all leagues.`);
    console.log("Done.");
}

main()
    .catch((err) => console.error("\nCleanup failed:", err))
    .finally(() => mongoose.connection.close());
