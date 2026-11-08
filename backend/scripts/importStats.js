// Import real weekly stats for one sport
// Run from backend/:
// node scripts/importStats.js NFL 2026 9              one week
// node scripts/importStats.js NFL 2026 1-9            a range of weeks
// node scripts/importStats.js NFL 2025 1-17 NFL-2026  last season's real stats, saved into this league's NFL-2026 season (for testing)
//
// League week = real NFL week (weeks 1-14 regular season, 15-17 playoffs).
// The sport's player import has to run first. Safe to re-run: each week's
// scores are replaced, so stat corrections are picked up.
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../src/db");
const { importWeekStats } = require("../src/services/statsImport");
const { fetchNflWeekStats, mapSleeperStatLine } = require("../src/importers/nflStats");

const STATS_IMPORTERS = {
    NFL: {
        fetchWeek: fetchNflWeekStats,
        // Defenses use different set of stats
        mapStatLine: (sourceStats, player) => 
            mapSleeperStatLine(sourceStats, { isDefense: player.position === "DST" }),
    },
};

// "9" -> [9], "1-9" -> [1, 2, ..., 9]
function parseWeeks(text) {
    const [start, end] = String(text).split("-").map(Number);
    const last = end ?? start;
    if (!Number.isInteger(start) || !Number.isInteger(last) || start < 1 || last < start) return null;
    return Array.from({ length: last - start + 1 }, (_, i) => start + i);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
    const [sportArg, seasonArg, weeksArg, sportSeasonArg] = process.argv.slice(2);
    const sport = (sportArg || "").toUpperCase();
    const importer = STATS_IMPORTERS[sport];
    const season = Number(seasonArg);
    const weeks = parseWeeks(weeksArg);

    if (!importer || !Number.isInteger(season) || !weeks) {
        console.log("Usage: node scripts/importStats.js <sport> <season> <week or range> [sportSeason]");
        console.log("Example: node scripts/importStats.js NFL 2026 1-9");
        console.log(`Available: ${Object.keys(STATS_IMPORTERS).join(", ")}`);
        return;
    }

    // Which of this league's seasons the stats are saved into
    const sportSeason = sportSeasonArg || `${sport}-${season}`;

    await connectDB();
    console.log(`\nImporting ${sport} ${season} weeks ${weeks[0]}-${weeks[weeks.length - 1]} into ${sportSeason}`);

    for (const week of weeks) {
        const statsByExternalId = await importer.fetchWeek(season, week);
        const result = await importWeekStats({
            sport,
            sportSeason,
            week,
            statsByExternalId,
            mapStatLine: importer.mapStatLine,
        });
        console.log(` Week ${week}: ${result.scored} players scored, ${result.noStats} without stats`);
        await sleep(500); // limit usage on free API
    }

    console.log("\nDone. Re-score the affected matchups so standings use the new numbers.");
}

main()
    .catch((err) => console.error("\nStats import failed:", err.message))
    .finally(() => mongoose.connection.close());