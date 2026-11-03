// Schedule routes /api/schedule/:sport/:sportSeason
// Typical season flow for one sport:
//   1. POST .../regular          create the regular season
//   2. score each week           (POST /api/matchups/score-week)
//   3. POST .../playoffs/next    create playoff round 1
//   4. score that week, then POST .../playoffs/next again, until a champion is crowned

const express = require("express");
const Team = require("../models/Team");
const Matchup = require("../models/Matchup");
const { SPORTS_LIST, SPORT_SEASON_LENGTHS } = require("../config/leagueConfig");
const { generateSportSchedule, generatePlayoffRound } = require("../services/scheduleGenerator");
const { getPlayoffState } = require("../services/playoffState");

const router = express.Router();

// Reject anything that isn't NFL/NBA/MLB/NHL
router.param("sport", (req, res, next, sport) => {
    if (!SPORTS_LIST.includes(sport)) {
        return res.status(400).json({ error: `Unknown sport: ${sport}` });
    }
    next();
})

// CREATE regular season
// Optional body { "regularSeasonWeeks": 14 }
router.post("/:sport/:sportSeason/regular", async (req, res) => {
    const {sport, sportSeason } = req.params;

    const existing = await Matchup.countDocuments({ sport, sportSeason, isPlayoff: false });
    if (existing > 0) {
        return res.status(409).json({ error: `${sportSeason} already has a regular season schedule` });
    }

    const teams = await Team.find();
    if (teams.length < 2) {
        return res.status(400).json({ error: "Need at least 2 teams to create schedule"});
    }

    const weeks = Number(req.body?.regularSeasonWeeks) || SPORT_SEASON_LENGTHS[sport].regularSeasonWeeks;
    const matchups = await generateSportSchedule(
        teams.map((t) => t._id),
        sport,
        sportSeason,
        weeks
    );

    res.status(201).json({ message: `Created ${matchups.length} matchups over ${weeks} weeks`});
});

// Create the next playoff round
router.post("/:sport/:sportSeason/playoffs/next", async (req, res) => {
    const { sport, sportSeason } = req.params;

    const regular = await Matchup.find({ sport, sportSeason, isPlayoff: false });
    if (regular.length === 0) {
        return res.status(400).json({ error: "No regular seasons exists for this sport season" });
    }
    if (regular.some((m) => !m.isFinal)) {
        return res.status(400).json({ error: "Every regular season matchup must be scored first" });
    }

    const { state } = await getPlayoffState(sport, sportSeason);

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

    // Playoff weeks continue right after last regular season week
    const lastRegularWeek = regular.reduce((max, m) => Math.max(max, m.week), 0);
    const week = lastRegularWeek + round;

    const { byes, matchups } = await generatePlayoffRound(sport, sportSeason, week, round, state.alive);
    res.status(201).json({ round, week, byes, matchups });
});

// Wipe sport season's matchups to start over
router.delete("/:sport/:sportSeason", async (req, res) => {
    const { sport, sportSeason } = req.params;
    const result = await Matchup.deleteMany({ sport, sportSeason });
    res.json({ message: "Schedule deleted", deleted: result.deletedCount });
});

module.exports = router;