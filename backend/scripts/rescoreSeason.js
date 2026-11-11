// Re-score every regular season matchup in one sport season so standings reflect newly imported stats
// Run from backend/: node scripts/rescoreSeason.js NFL NFL-2026
// Playoff matchups not touched
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../src/db");
const Matchup = require("../src/models/Matchup");
const { scoreMatchup } = require("../src/services/matchupScoring");
const { takeLeagueFlag, resolveLeague } = require("./lib/resolveLeague");

async function main() {
    const { leagueArg, rest } = takeLeagueFlag(process.argv.slice(2));
    const [sportArg, sportSeason] = rest;
    const sport = (sportArg || "").toUpperCase();

    if (!sport || !sportSeason) {
        console.log("Usage: node scripts/rescoreSeason.js <sport> <sportSeason> [--league <name or id]");
        console.log("Example: node scripts/rescoreSeason.js NFL NFL-2026");
        return;
    }

    await connectDB();
    const league = await resolveLeague(leagueArg);

    const matchups = await Matchup.find({ league: league._id, sport, sportSeason, isPlayoff: false }).sort({ week: 1 });
    if (matchups.length === 0) {
        console.log(`No regular season matchups found for ${sportSeason} in ${league.name}.`);
        return;
    }

    for (const matchup of matchups) {
        await scoreMatchup(matchup);
    }
    console.log(`Re-scored ${matchups.length} ${sportSeason} regular season matchups in ${league.name}`);
}

main()
    .catch((err) => console.error("\nRe-score failed:", err.message))
    .finally(() => mongoose.connection.close());