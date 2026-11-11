// Creates each sport's regular-season schedule (round robin), and
// creates playoff rounds one at a time as the bracket advances.

const Matchup = require("../models/Matchup");
const { SPORT_SEASON_LENGTHS } = require("../config/leagueConfig");
const { seedPlayoffRound } = require("./playoffSeeding");

// One round robin cycle. Returns an array of rounds, each round being
// an array of [teamA, teamB] pairs. Odd team counts get a null bye.
function roundRobinCycle(teamIds) {
    const teams = [...teamIds];
    if (teams.length % 2 !== 0) teams.push(null);

    const numRounds = teams.length - 1;
    const half = teams.length / 2;
    const rounds = [];

    let rotating = [...teams];
    for (let r = 0; r < numRounds; r++) {
        const pairs = [];
        for (let i = 0; i < half; i++) {
            const a = rotating[i];
            const b = rotating[rotating.length - 1 - i];
            if (a !== null && b !== null) pairs.push([a, b]);
        }
        rounds.push(pairs);

        // Rotate everyone except the first team
        rotating = [rotating[0], ...rotating.slice(-1), ...rotating.slice(1, -1)];
    }

    return rounds;
}

function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

// Regular season for ONE sport. Weeks are that sport's own weeks,
// starting at 1. Season length defaults to leagueConfig.js.
// @param options.league the fantasy league these matchups belong to
async function generateSportSchedule(
    teamIds,
    sport,
    sportSeason,
    regularSeasonWeeks = SPORT_SEASON_LENGTHS[sport].regularSeasonWeeks,
    { league = null } = {}
) {
    const matchupsToCreate = [];

    let week = 1;
    let teamOrder = [...teamIds];

    while (week <= regularSeasonWeeks) {
        const cycle = roundRobinCycle(teamOrder);

        for (const round of cycle) {
            if (week > regularSeasonWeeks) break;

            for (const [homeTeam, awayTeam] of round) {
                matchupsToCreate.push({ league, sport, sportSeason, week, homeTeam, awayTeam });
            }
            week++;
        }

        // Reshuffle so repeated cycles don't repeat the same week order
        teamOrder = shuffle(teamOrder);
    }

    return Matchup.insertMany(matchupsToCreate);
}

// Creates the matchups for ONE playoff round from whoever is still
// alive. Returns the bye teams and the created Matchup documents.
// @param options.league the fantasy league these matchups belong to
async function generatePlayoffRound(sport, sportSeason, week, round, aliveTeams, { league = null } = {}) {
    const { byes, pairs } = seedPlayoffRound(aliveTeams);

    const docs = pairs.map(([higher, lower]) => ({
        league,
        sport,
        sportSeason,
        week,
        homeTeam: higher.teamId,
        awayTeam: lower.teamId,
        isPlayoff: true,
        playoffRound: round,
    }));

    const matchups = docs.length ? await Matchup.insertMany(docs) : [];
    return { byes, matchups };
}

module.exports = { generateSportSchedule, generatePlayoffRound, roundRobinCycle };