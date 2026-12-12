// Player routes. Players are shared by every league, so this router is
// mounted in two places:
//   /api/players                      all players, no league info
//   /api/leagues/:leagueId/players    same players, plus who owns them in that league
//
// Ownership (which fantasy team has a player) lives in RosterSpot and is
// different in every league, so team and free agent filters only work
// inside a league.

const express = require("express");
const Player = require("../models/Player");
const RosterSpot = require("../models/RosterSpot");

const router = express.Router();

// List players: ?sport=NFL&position=QB&search=mahomes
//   &active=true   only players still on a real team
//   &limit=50      return at most this many (the frontend uses this so it
//                  never pulls all ~2,000 NFL players at once)
// Inside a league, also: &team=<teamId> or &freeAgents=true
router.get("/", async (req, res) => {
    const { sport, position, search, team, freeAgents, active, limit } = req.query;

    if ((team || freeAgents) && !req.league) {
        return res.status(400).json({
            error: "Team and free agent filters need a league: use /api/leagues/:leagueId/players",
        });
    }

    const filter = {};
    if (sport) filter.sport = sport;
    if (position) filter.position = position;
    // $ne: false also keeps players that never had the field set (the
    // made-up players from the seed script)
    if (active === "true") filter.active = { $ne: false };
    if (search) {
        // Case-insensitive name search; escape regex characters in the input
        const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        filter.name = { $regex: escaped, $options: "i" };
    }

    let ownerByPlayer = new Map();
    if (req.league) {
        const spots = await RosterSpot.find({ league: req.league._id });
        ownerByPlayer = new Map(spots.map((s) => [s.player.toString(), s.team.toString()]));

        if (team) {
            filter._id = { $in: spots.filter((s) => s.team.toString() === team).map((s) => s.player) };
        } else if (freeAgents === "true") {
            filter._id = { $nin: spots.map((s) => s.player) };
        }
    }

    let playerQuery = Player.find(filter).sort({ sport: 1, position: 1, name: 1 });
    if (limit) {
        const max = Number.parseInt(limit, 10);
        if (!(max > 0)) {
            return res.status(400).json({ error: "limit must be a positive number" });
        }
        playerQuery = playerQuery.limit(max);
    }
    const players = await playerQuery;

    // Inside a league, show which team owns each player (null = free agent)
    const result = req.league
        ? players.map((p) => ({ ...p.toObject(), fantasyTeam: ownerByPlayer.get(p._id.toString()) ?? null }))
        : players;

    res.json(result);
});

router.get("/:id", async (req, res) => {
    const player = await Player.findById(req.params.id);
    if (!player) {
        return res.status(404).json({ error: "Player not found" });
    }
    res.json(player);
});

module.exports = router;
