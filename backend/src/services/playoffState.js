// Rebuilds where a sport's playoff stand, using what is saved in database
// Routes use this to create next round and find champion for placement points

const Matchup = require("../models/Matchup");
const { computeSportStandings } = require("./standings");
const { getPlayoffStructure, resolvePlayoffRound } = require("./playoffSeeding");
const { leagueFilter } = require("../utils/leagueFilter");

// No database so it can be unit tested
// @param standings Array<{ teamId, seed }> regular season, sorted best first
// @param playoffMatchups Array<{ playoffRound, isFinal, homeTeam, awayTeam, homeScore, awayScore }>
// @param playoffTeams how many teams make the playoffs
function derivePlayoffState(standings, playoffMatchups, playoffTeams) {
    let alive = standings
        .slice(0, playoffTeams)
        .map((r) => ({ teamId: r.teamId.toString(), seed: r.seed }));
 
    const eliminatedRound = {};
    let roundsCompleted = 0;
    let pendingRound = null;
 
    const maxRound = playoffMatchups.reduce((max, m) => Math.max(max, m.playoffRound), 0);
 
    for (let round = 1; round <= maxRound; round++) {
        const roundMatchups = playoffMatchups.filter((m) => m.playoffRound === round);
 
        // A round with unscored games stops here until it's scored
        if (roundMatchups.some((m) => !m.isFinal)) {
            pendingRound = round;
            break;
        }
 
        const { advancing, eliminated } = resolvePlayoffRound(alive, roundMatchups);
        eliminated.forEach((t) => {
            eliminatedRound[t.teamId.toString()] = round;
        });
        alive = advancing;
        roundsCompleted = round;
    }
 
    const complete = pendingRound === null && alive.length === 1;
 
    return {
        alive,
        eliminatedRound,
        roundsCompleted,
        pendingRound,
        complete,
        championId: complete ? alive[0].teamId : null,
    };
}
 
// Database part: loads standings and playoff matchups, then derives state
async function getPlayoffState(sport, sportSeason, { league } = {}) {
    const standings = await computeSportStandings(sport, sportSeason, { league });
    if (standings.length === 0) {
        return { standings, state: null };
    }
 
    const { playoffTeams } = getPlayoffStructure(standings.length);
    const playoffMatchups = await Matchup.find({
        ...leagueFilter(league),
        sport,
        sportSeason,
        isPlayoff: true });
 
    return { standings, state: derivePlayoffState(standings, playoffMatchups, playoffTeams) };
}
 
module.exports = { derivePlayoffState, getPlayoffState };