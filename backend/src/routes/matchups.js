// Matchup routes, always inside one league (req.league):
//   /api/leagues/:leagueId/matchups
//
// Scores are calculated from PlayerScore data through the best-ball
// lineup optimizer, never typed in by hand.

const express = require("express");
const Matchup = require("../models/Matchup");
const { scoreMatchup } = require("../services/matchupScoring");

const router = express.Router();

// List matchups, filtered: ?sport=NFL&sportSeason=NFL-2026&week=3&playoff=true
router.get("/", async (req, res) => {
    const { sport, sportSeason, week, playoff } = req.query;
    const filter = { league: req.league._id };

    if (sport) filter.sport = sport;
    if (sportSeason) filter.sportSeason = sportSeason;
    if (week) filter.week = Number(week);
    if (playoff === "true") filter.isPlayoff = true;
    if (playoff === "false") filter.isPlayoff = false;

    const matchups = await Matchup.find(filter)
        .sort({ sport: 1, week: 1 })
        .populate("homeTeam")
        .populate("awayTeam");

    res.json(matchups);
});

// Score every matchup in one sport's week
// Body: { "sport": "NFL", "sportSeason": "NFL-2026", "week": 3 }
router.post("/score-week", async (req, res) => {
    const { sport, sportSeason, week } = req.body ?? {};
    if (!sport || !sportSeason || !week) {
        return res.status(400).json({ error: "sport, sportSeason, and week are required" });
    }

    const matchups = await Matchup.find({ league: req.league._id, sport, sportSeason, week: Number(week) });
    if (matchups.length === 0) {
        return res.status(404).json({ error: "No matchups found for that week" });
    }

    for (const m of matchups) {
        await scoreMatchup(m);
    }

    res.json({ message: `Scored ${matchups.length} matchup(s)`, matchups });
});

router.get("/:id", async (req, res) => {
    const matchup = await Matchup.findOne({ _id: req.params.id, league: req.league._id })
        .populate("homeTeam")
        .populate("awayTeam");
    if (!matchup) {
        return res.status(404).json({ error: "Matchup not found" });
    }
    res.json(matchup);
});

// Score (or re-score) one matchup
router.post("/:id/score", async (req, res) => {
    const matchup = await Matchup.findOne({ _id: req.params.id, league: req.league._id });
    if (!matchup) {
        return res.status(404).json({ error: "Matchup not found" });
    }

    await scoreMatchup(matchup);
    res.json(matchup);
});

module.exports = router;
