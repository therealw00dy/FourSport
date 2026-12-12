// League routes: /api/leagues
//
// Everything that belongs to a league is mounted underneath it
//  /api/leagues/:leagueId/teams
//  /api/leagues/:leagueId/players
//  /api/leagues/:leagueId/matchups
//  /api/leagues/:leagueId/schedule
//  /api/leagues/:leagueId/standings

const express = require("express");
const League = require("../models/League");
const Team = require("../models/Team");
const { loadLeague } = require("../middleware/league");

const teamRoutes = require("./teams");
const playerRoutes = require("./players");
const matchupRoutes = require("./matchups");
const scheduleRoutes = require("./schedule");
const standingsRoutes = require("./standings");

const router = express.Router();

// All leagues
router.get("/", async (req, res) => {
    const leagues = await League.find().sort({ createdAt: 1 });
    res.json(leagues);
});

// Create a league. Body: { "name": "QuesoMen" }
router.post("/", async (req, res) => {
    const league = await League.create({ name: req.body?.name });
    res.status(201).json(league);
});

// Every route here loads the league from URL first
router.use("/:leagueId", loadLeague);

// One league with its teams
router.get("/:leagueId", async (req, res) => {
    const teams = await Team.find({ league: req.league._id });
    res.json({ league: req.league, teams });
});

router.use("/:leagueId/teams", teamRoutes);
router.use("/:leagueId/players", playerRoutes);
router.use("/:leagueId/matchups", matchupRoutes);
router.use("/:leagueId/schedule", scheduleRoutes);
router.use("/:leagueId/standings", standingsRoutes);

module.exports = router;