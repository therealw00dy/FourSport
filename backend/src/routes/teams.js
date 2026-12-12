// Team routes, always inside one league (req.league):
//  /api/leagues/:leagueId/teams

const express = require("express");
const Team = require("../models/Team");
const RosterSpot = require("../models/RosterSpot");
const Player = require("../models/Player");

const router = express.Router();

// A team in this league, or null
function findTeam(req, teamId) {
    return Team.findOne({ _id: teamId, league: req.league._id });
}

// All teams in the league
router.get("/", async (req, res) => {
    const teams = await Team.find({ league: req.league._id });
    res.json(teams);
});

// One team plus its full roster across all 4 sports
router.get("/:id", async (req, res) => {
    const team = await findTeam(req, req.params.id);
    if (!team) {
        return res.status(404).json({ error: "Team not found" });
    }

    const spots = await RosterSpot.find({ team: team._id }).populate("player");
    const roster = spots
        .map((spot) => spot.player)
        .filter(Boolean)
        .sort((a, b) => a.sport.localeCompare(b.sport) || a.position.localeCompare(b.position));

    res.json({ team, roster });
});

// Create a team in this league
router.post("/", async (req, res) => {
    const { name, owner } = req.body ?? {};
    const team = await Team.create({ league: req.league._id, name, owner });
    res.status(201).json(team);
});

// Update a team (only name/owner can be changed here)
router.put("/:id", async (req, res) => {
    const { name, owner } = req.body ?? {};
    const team = await Team.findOneAndUpdate(
        { _id: req.params.id, league: req.league._id },
        { name, owner },
        { new: true, runValidators: true }
    );
    if (!team) {
        return res.status(404).json({ error: "Team not found" });
    }
    res.json(team);
});

// Delete a team. Its players become free agents in this league.
router.delete("/:id", async (req, res) => {
    const team = await Team.findOneAndDelete({ _id: req.params.id, league: req.league._id });
    if (!team) {
        return res.status(404).json({ error: "Team not found" });
    }

    const result = await RosterSpot.deleteMany({ team: team._id });
    res.json({ message: "Team deleted", playersReleased: result.deletedCount });
});

// Add a free agent to a team. Body: { "playerId": "<id>" }
router.post("/:id/roster", async (req, res) => {
    const team = await findTeam(req, req.params.id);
    if (!team) {
        return res.status(404).json({ error: "Team not found" });
    }

    const player = await Player.findById(req.body?.playerId);
    if (!player) {
        return res.status(404).json({ error: "Player not found" });
    }

    const taken = await RosterSpot.findOne({ league: req.league._id, player: player._id });
    if (taken) {
        return res.status(409).json({ error: `${player.name} is already on a team in this league` });
    }

    await RosterSpot.create({ league: req.league._id, team: team._id, player: player._id });
    res.status(201).json({ message: `${player.name} added to ${team.name}` });
});

// Drop a player from a team; they become a free agent in this league
router.delete("/:id/roster/:playerId", async (req, res) => {
    const team = await findTeam(req, req.params.id);
    if (!team) {
        return res.status(404).json({ error: "Team not found" });
    }

    const result = await RosterSpot.deleteOne({ team: team._id, player: req.params.playerId });
    if (result.deletedCount === 0) {
        return res.status(404).json({ error: "That player isn't on this team" });
    }
    res.json({ message: "Player dropped" });
});

module.exports = router;