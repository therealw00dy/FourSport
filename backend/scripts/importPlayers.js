// Import real players from one sport
// node scripts/importPlayers.js NFL
// Safe to run at any time. Updates names, teams, positions, adds new players, and marks players inactive
// Does not change fantasy rosters
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../src/db");
const { importPlayers } = require("../src/services/playerImport");

// One importer per sport

const IMPORTERS = {
    NFL: require("../src/importers/nfl").fetchNflPlayers,
};

async function main() {
    const sport = (process.argv[2] || "").toUpperCase();
    const fetchPlayers = IMPORTERS[sport];

    if (!fetchPlayers) {
        console.log("Use: node scripts/importPlayers.js <sport>");
        console.log(`Available: ${Object.keys(IMPORTERS).join(", ")}`);
        return;
    }

    await connectDB();

    console.log(`\nfetching ${sport} players...`);
    const players = await fetchPlayers();

    const result = await importPlayers(sport, players);
    console.log("\nImport finished:", result);
}

main()
    .catch((err) => console.error("\nImport failed:", err.message))
    .finally(() => mongoose.connection.close());