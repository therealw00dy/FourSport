// Player routes /api/players
// Basis where player trade logic can be built later

const express = require("express");
const Player = require("../models/Player");

const router = express.Router();

// List players, optionally filtered /api/players?sport=NFL&team=<teamId>&freeAgents=true
router.get("/", async (req, res) => {
    const { sport, team, freeAgents } = req.query;
    const filter = {};

    if (sport) filter.sport = sport;
    if (team) filter.fantasyTeam = team;
    if (freeAgents === "true") filter.fantasyTeam = null;

    const players = await Player.find(filter).sort({ sport: 1, position: 1, name: 1 });
    res.json(players);
});

router.get("/:id", async (req, res) => {
    const player = await Player.findById(req.params.id);
    if (!player) {
        return res.status(404).json({ error: "Player not found" });
    }
    res.json(players);
});

router.post("/", async (req, res) => {
    const { name, sport, position, realTeam, externalId, fantasyTeam } = req.body;
    const player = await Player.create({ name, sport, position, realTeam, externalId, fantasyTeam });
    res.status(201).json(player);
});

// UPDATE a player. Send { "fantasyTeam": "<teamId>" } to move them, or { "fantasyTeam": null } to send to free agency
router.put("/:id", async (req, res) => {
    const allowed = ["name", "sport", "position", "realTeam", "externalId", "fantasyTeam"];
    const updates = {};
    for (const key of allowed) {
        if (key in req.body) updates[key] = req.body[key];
    }

    const player = await Player.findByIdAndUpdate(req.params.id, updates, {
        new: true,
        runValidators: true,
    });
    if (!player) {
        return res.status(404).json({ error: "Player not found" });
    }
    res.json(player);
});

// DELETE
router.delete("/:id", async (req, res) => {
    const player = await Player.findByIdAndDelete(req.params.id);
    if (!player) {
        return res.status(404).json({ error: "Player not found" });
    }
    res.json({ message: "Player deleted" });
});

module.exports = router;