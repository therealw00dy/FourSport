// Scores one team in one sport for one week, using the best-ball
// lineup optimizer, and scores full matchups from that.

const PlayerScore = require("../models/PlayerScore");
const RosterSpot = require("../models/RosterSpot");
require("../models/Player");
const { getOptimalLineup } = require("./lineupOptimizer");

// Team's players in one sport. Roster moved to RosterSpot so the same player can be on different teams in different leagues
async function getTeamPlayers(teamId, sport) {
    const spots = await RosterSpot.find({ team: teamId }).populate("player");
    return spots
        .map((spot) => spot.player)
        // A spot can point at a player that was deleted, skip
        .filter((player) => player && player.sport === sport);
}

async function computeTeamSportWeekScore(teamId, sport, sportSeason, week) {
    const players = await getTeamPlayers(teamId, sport);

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
        positions: p.positions,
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