// Standings /api/standings
//   GET /api/standings/overall/:year           placement points across sports
//   GET /api/standings/:sport/:sportSeason     one sport's standings + playoff status

const express = require("express");
const Team = require("../models/Team");
const { SPORTS_LIST, OVERALL_SEASONS } = require("../config/leagueConfig");
const { getPlayoffState } = require("../services/playoffState");
const { computeFinalPlacement, computeOverallPlacementPoints } = require("../services/placements");

const router = express.Router();

// Adds each team's name to ID for easier display
async function withTeamNames(rows) {
    const teams = await Team.find();
    const nameOf = new Map(teams.map((t) => [t._id.toString(), t.name]));
    return rows.map((r) => ({ ...r, teamName: nameOf.get(r.teamId.toString()) || "Unknown team" }));
}

// Stays above /:sport/:sportSeason or "overall" is read as a sport name
router.get("/overall/:year", async (req, res) => {
    const sportSeasons = OVERALL_SEASONS[req.params.year];
    if (!sportSeasons) {
        return res.status(404).json({ error: `No overall season configured for ${req.params.year}` });
    }

    const leagueSize = await Team.countDocuments();
    const sportPlacements = {};
    const incomplete = [];

    for (const [sport, sportSeason] of Object.entries(sportSeasons)) {
        const { standings, state } = await getPlayoffState(sport, sportSeason);

        if (!state || !state.complete) {
            incomplete.push(sport);
            continue;
        }

        sportPlacements[sport] = computeFinalPlacement(standings, {
            championId: state.championId,
            eliminatedRound: state.eliminatedRound,
        });
    }

    const overall = computeOverallPlacementPoints(sportPlacements, leagueSize);

    res.json({
        year: Number(req.params.year),
        // Sports that haven't finished their playoffs aren't counted
        incompleteSports: incomplete,
        standings: await withTeamNames(overall),
    });
});

router.get("/:sport/:sportSeason", async (req, res) => {
    const { sport, sportSeason } = req.params;
    if (!SPORTS_LIST.includes(sport)) {
        return res.status(400).json({ error: `Unknown sport: ${sport}` });
    }

    const { standings, state } = await getPlayoffState(sport, sportSeason);
    if (!state) {
        return res.status(404).json({ error: "No scored regular season games for this sport season" });
    }

    const response = {
        sport,
        sportSeason,
        standings: await withTeamNames(standings),
        playoffs: {
            complete: state.complete,
            roundsCompleted: state.roundsCompleted,
            pendingRound: state.pendingRound,
            championId: state.championId,
        },
    };

    if (state.complete) {
        const placement = computeFinalPlacement(standings, {
            championId: state.championId,
            eliminatedRound: state.eliminatedRound,
        });
        response.finalPlacement = await withTeamNames(placement);
    }

    res.json(response);
});

module.exports = router;