// Standings routes, always inside one league (req.league):
//   GET .../standings/overall/:year           placement points across sports
//   GET .../standings/:sport/:sportSeason     one sport's standings + playoff status

const express = require("express");
const Team = require("../models/Team");
const { SPORTS_LIST, OVERALL_SEASONS } = require("../config/leagueConfig");
const { getPlayoffState } = require("../services/playoffState");
const { computeFinalPlacement, computeOverallPlacementPoints } = require("../services/placements");

const router = express.Router();

// Adds each team's name next to its id, for easier display
async function withTeamNames(req, rows) {
    const teams = await Team.find({ league: req.league._id });
    const nameOf = new Map(teams.map((t) => [t._id.toString(), t.name]));
    return rows.map((r) => ({ ...r, teamName: nameOf.get(r.teamId.toString()) || "Unknown team" }));
}

// NOTE: this route must stay above "/:sport/:sportSeason", or
// "overall" would be read as a sport name.
router.get("/overall/:year", async (req, res) => {
    const sportSeasons = OVERALL_SEASONS[req.params.year];
    if (!sportSeasons) {
        return res.status(404).json({ error: `No overall season configured for ${req.params.year}` });
    }

    const inLeague = { league: req.league._id };
    const leagueSize = await Team.countDocuments(inLeague);
    const sportPlacements = {};
    const incomplete = [];

    for (const [sport, sportSeason] of Object.entries(sportSeasons)) {
        const { standings, state } = await getPlayoffState(sport, sportSeason, inLeague);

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
        // Sports that haven't finished their playoffs yet aren't counted
        incompleteSports: incomplete,
        standings: await withTeamNames(req, overall),
    });
});

router.get("/:sport/:sportSeason", async (req, res) => {
    const { sport, sportSeason } = req.params;
    if (!SPORTS_LIST.includes(sport)) {
        return res.status(400).json({ error: `Unknown sport: ${sport}` });
    }

    const { standings, state } = await getPlayoffState(sport, sportSeason, { league: req.league._id });
    if (!state) {
        return res.status(404).json({ error: "No scored regular season games for this sport season" });
    }

    const response = {
        sport,
        sportSeason,
        standings: await withTeamNames(req, standings),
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
        response.finalPlacement = await withTeamNames(req, placement);
    }

    res.json(response);
});

module.exports = router;
