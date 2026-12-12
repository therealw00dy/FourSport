// Schedule routes, always inside one league (req.league):
//   /api/leagues/:leagueId/schedule/:sport/:sportSeason
//
// Typical season flow for one sport:
//   1. POST .../regular          create the regular season
//   2. score each week           (POST .../matchups/score-week)
//   3. POST .../playoffs/next    create playoff round 1
//   4. score that week, then POST .../playoffs/next again, until a champion is crowned

const express = require("express");
const Team = require("../models/Team");
const Matchup = require("../models/Matchup");
const { SPORTS_LIST, SPORT_SEASON_LENGTHS } = require("../config/leagueConfig");
const { generateSportSchedule, generatePlayoffRound } = require("../services/scheduleGenerator");
const { getPlayoffState } = require("../services/playoffState");

const router = express.Router();

// Reject anything that isn't NFL/NBA/MLB/NHL before any route runs
router.param("sport", (req, res, next, sport) => {
    if (!SPORTS_LIST.includes(sport)) {
        return res.status(400).json({ error: `Unknown sport: ${sport}` });
    }
    next();
});

// Create the regular season. Optional body: { "regularSeasonWeeks": 14 }
router.post("/:sport/:sportSeason/regular", async (req, res) => {
    const { sport, sportSeason } = req.params;
    const inLeague = { league: req.league._id };

    const existing = await Matchup.countDocuments({ ...inLeague, sport, sportSeason, isPlayoff: false });
    if (existing > 0) {
        return res.status(409).json({ error: `${sportSeason} already has a regular season schedule` });
    }

    const teams = await Team.find(inLeague);
    if (teams.length < 2) {
        return res.status(400).json({ error: "Need at least 2 teams to make a schedule" });
    }

    const weeks = Number(req.body?.regularSeasonWeeks) || SPORT_SEASON_LENGTHS[sport].regularSeasonWeeks;
    const matchups = await generateSportSchedule(
        teams.map((t) => t._id),
        sport,
        sportSeason,
        weeks,
        inLeague
    );

    res.status(201).json({ message: `Created ${matchups.length} matchups over ${weeks} weeks` });
});

// Create the next playoff round, once everything before it is scored
router.post("/:sport/:sportSeason/playoffs/next", async (req, res) => {
    const { sport, sportSeason } = req.params;
    const inLeague = { league: req.league._id };

    const regular = await Matchup.find({ ...inLeague, sport, sportSeason, isPlayoff: false });
    if (regular.length === 0) {
        return res.status(400).json({ error: "No regular season exists for this sport season" });
    }
    if (regular.some((m) => !m.isFinal)) {
        return res.status(400).json({ error: "Every regular season matchup must be scored first" });
    }

    const { state } = await getPlayoffState(sport, sportSeason, inLeague);

    if (state.complete) {
        return res.status(400).json({ error: "Playoffs are already complete", championId: state.championId });
    }
    if (state.pendingRound !== null) {
        return res.status(400).json({ error: `Playoff round ${state.pendingRound} must be scored first` });
    }

    const round = state.roundsCompleted + 1;
    const playoffWeeks = SPORT_SEASON_LENGTHS[sport].playoffWeeks;
    if (round > playoffWeeks) {
        return res.status(400).json({ error: `Playoffs need more than the ${playoffWeeks} configured weeks` });
    }

    // Playoff weeks continue right after the last regular season week
    const lastRegularWeek = regular.reduce((max, m) => Math.max(max, m.week), 0);
    const week = lastRegularWeek + round;

    const { byes, matchups } = await generatePlayoffRound(sport, sportSeason, week, round, state.alive, inLeague);
    res.status(201).json({ round, week, byes, matchups });
});

// Wipe a sport season's matchups (regular season and playoffs) in this league
router.delete("/:sport/:sportSeason", async (req, res) => {
    const { sport, sportSeason } = req.params;
    const result = await Matchup.deleteMany({ league: req.league._id, sport, sportSeason });
    res.json({ message: "Schedule deleted", deleted: result.deletedCount });
});

module.exports = router;
