// Load environment variables
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./db");
const { SPORTS_LIST, SPORT_SEASON_LENGTHS, OVERALL_SEASONS } = require("./config/leagueConfig");
const { PLAYOFF_STRUCTURE } = require("./services/playoffSeeding");
const leagueRoutes = require("./routes/leagues");

const teamRoutes = require("./routes/teams");
const playerRoutes = require("./routes/players");
const matchupRoutes = require("./routes/matchups");
const scheduleRoutes = require("./routes/schedule");
const standingsRoutes = require("./routes/standings");

connectDB();

const app = express();
app.use(cors()); // lets a frontend on a different port call this API
app.use(express.json());

// Status check
app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
});

// League settings for frontend
// Reads labels and playoff sizes from leagueConfig.js
app.get("/api/league", (req, res) => {
    const years = Object.keys(OVERALL_SEASONS).map(Number);
    res.json({
        sports: SPORTS_LIST,
        seasonLengths: SPORT_SEASON_LENGTHS,
        overallSeasons: OVERALL_SEASONS,
        currentYear: Math.max(...years),
        playoffStructure: PLAYOFF_STRUCTURE,
    });
});

// Routes

// League routes: everything for one league lives under /api/leagues/:leagueId
app.use("/api/leagues", leagueRoutes);

// Players are shared by every league
app.use("/api/players", playerRoutes);

// Anything that didn't match a route above
app.use((req, res) => {
    res.status(404).json({ error: `No route for ${req.method} ${req.originalUrl}` });
});

// Error handler. Express 5 sends errors from async routes here
// automatically, so routes don't each need their own try/catch.
app.use((err, req, res, next) => {
    // Bad ObjectId in the URL, or a model validation failure
    if (err.name === "CastError" || err.name === "ValidationError") {
        return res.status(400).json({ error: err.message });
    }

    console.error(err);
    res.status(500).json({ error: "Server error" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));