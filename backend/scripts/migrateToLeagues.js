// One-time move from a single league to multiple leagues.
//
// Run from backend/:  node scripts/migrateToLeagues.js "QuesoMen"
//
// Puts every existing team and matchup into one league (created if it
// doesn't exist yet), and copies each player's current fantasy team into
// a RosterSpot for that league. Player.fantasyTeam is left in place, so
// the app keeps working exactly as before until each part is switched
// over to the new structure.
//
// Safe to run more than once: anything already in a league is skipped,
// and roster spots are updated rather than duplicated.

require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../src/db");

const League = require("../src/models/League");
const Team = require("../src/models/Team");
const Matchup = require("../src/models/Matchup");
const Player = require("../src/models/Player");
const RosterSpot = require("../src/models/RosterSpot");

async function main() {
    const leagueName = process.argv[2] || "QuesoMen";

    await connectDB();

    // 1. The league everything moves into
    let league = await League.findOne({ name: leagueName });
    if (league) {
        console.log(`\nUsing existing league "${league.name}" (${league._id})`);
    } else {
        league = await League.create({ name: leagueName });
        console.log(`\nCreated league "${league.name}" (${league._id})`);
    }

    // 2. Teams and matchups that aren't in a league get moved in
    const noLeague = { $or: [{ league: { $exists: false } }, { league: null }] };

    const teams = await Team.updateMany(noLeague, { league: league._id });
    console.log(`Teams moved into the league: ${teams.modifiedCount}`);

    const matchups = await Matchup.updateMany(noLeague, { league: league._id });
    console.log(`Matchups moved into the league: ${matchups.modifiedCount}`);

    // 3. Copy current ownership into roster spots but only for teams that belong to this league
    const leagueTeamIds = (await Team.find({ league: league._id })).map((t) => t._id);
    const ownedPlayers = await Player.find({ fantasyTeam: { $in: leagueTeamIds } });

    if (ownedPlayers.length > 0) {
        const result = await RosterSpot.bulkWrite(
            ownedPlayers.map((player) => ({
                updateOne: {
                    filter: { league: league._id, player: player._id },
                    update: { $set: { team: player.fantasyTeam } },
                    upsert: true,
                },
            }))
        );
        console.log(`Roster spots created: ${result.upsertedCount}, updated: ${result.modifiedCount}`);
    } else {
        console.log("No rostered players found to copy.")
    }

    // 4. Quick check that every rostered player now has a roster spot
    const spots = await RosterSpot.countDocuments({ league: league._id });
    console.log(`\nRostered players: ${ownedPlayers.length}, roster spots in the league: ${spots}`);
    console.log(spots === ownedPlayers.length ? "Everything matches.\n" : "Counts differ, check before continuing.\n");
}

main()
    .catch((err) => console.error("\nMigration failed:", err.message))
    .finally(() => mongoose.connection.close());