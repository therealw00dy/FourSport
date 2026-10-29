// Scores one team in one sport for one week, using the best-ball
// lineup optimizer, and scores full matchups from that.

const Player = require("../models/Player");
const PlayerScore = require("../models/PlayerScore");
const { getOptimalLineup } = require("./lineupOptimizer");

async function computeTeamSportWeekScore(teamId, sport, sportSeason, week) {
    const players = await Player.find({ fantasyTeam: teamId, sport });

    if (players.length === 0) {
        return 0;
    }

    const scores = await PlayerScore.find({
        player: { $in: players.map((p) => p._id) },
        sportSeason,
        week,
    });

    const scoreByPlayerId = new Map(
        scores.map((s) => [s.player.toString(), s.fantasyPoints])
    );

    const rosterWithPoints = players.map((p) => ({
        playerId: p._id.toString(),
        position: p.position,
        // No recorded score that week = 0, but still slot-eligible
        points: scoreByPlayerId.get(p._id.toString()) || 0,
    }));

    const { totalPoints } = getOptimalLineup(sport, rosterWithPoints);
    return totalPoints;
}

// Scores both sides of a matchup and marks it final
async function scoreMatchup(matchup) {
    const { sport, sportSeason, week } = matchup;

    matchup.homeScore = await computeTeamSportWeekScore(matchup.homeTeam, sport, sportSeason, week);
    matchup.awayScore = await computeTeamSportWeekScore(matchup.awayTeam, sport, sportSeason, week);
    matchup.isFinal = true;

    await matchup.save();
    return matchup;
}

module.exports = { computeTeamSportWeekScore, scoreMatchup };