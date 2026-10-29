// Playoff bracket logic. No database access here, so everything in
// this file can be unit tested with plain objects.
//
// Field size and byes by league size, from the proposal:
//   6 teams  -> top 3, #1 seed gets a bye
//   8 teams  -> top 4, no byes
//   10 teams -> top 5, #1 seed gets a bye
//   12 teams -> top 6, top 2 seeds get a bye

const PLAYOFF_STRUCTURE = {
    6: { playoffTeams: 3 },
    8: { playoffTeams: 4 },
    10: { playoffTeams: 5 },
    12: { playoffTeams: 6 },
};

function getPlayoffStructure(leagueSize) {
    const structure = PLAYOFF_STRUCTURE[leagueSize];
    if (!structure) {
        throw new Error(`No playoff structure defined for a ${leagueSize}-team league`);
    }
    return structure;
}

function largestPowerOfTwoAtMost(n) {
    let p = 1;
    while (p * 2 <= n) p *= 2;
    return p;
}

// Seeds ONE playoff round from whoever is still alive.
//
// If the number of teams alive is a power of 2 (2, 4), everyone plays.
// If not (3, 5, 6), the top seeds get byes and only enough of the
// bottom seeds play to get the field down to a power of 2. This
// produces exactly the proposal's byes for every league size, and the
// reseeding ("1 seed plays the lowest advancing seed") happens
// automatically because every round re-sorts by original seed.
//
// @param aliveTeams Array<{ teamId, seed }>
// @returns {{ byes: Array, pairs: Array<[higherSeed, lowerSeed]> }}
function seedPlayoffRound(aliveTeams) {
    const sorted = [...aliveTeams].sort((a, b) => a.seed - b.seed);
    const n = sorted.length;

    if (n < 2) {
        return { byes: sorted, pairs: [] };
    }

    const target = largestPowerOfTwoAtMost(n);
    const gamesThisRound = target === n ? n / 2 : n - target;

    const byeCount = n - gamesThisRound * 2;
    const byes = sorted.slice(0, byeCount);
    const playing = sorted.slice(byeCount);

    // Best remaining seed vs worst remaining seed
    const pairs = [];
    for (let i = 0; i < gamesThisRound; i++) {
        pairs.push([playing[i], playing[playing.length - 1 - i]]);
    }

    return { byes, pairs };
}

// After a round's matchups are scored, figures out who advances.
// Higher score wins; an exact tie goes to the better (lower) seed.
//
// @param aliveTeams Array<{ teamId, seed }> everyone alive going into the round
// @param scoredMatchups Array<{ homeTeam, awayTeam, homeScore, awayScore }>
// @returns {{ advancing: Array, eliminated: Array }}
function resolvePlayoffRound(aliveTeams, scoredMatchups) {
    const seedOf = new Map(aliveTeams.map((t) => [t.teamId.toString(), t.seed]));
    const losers = new Set();

    for (const m of scoredMatchups) {
        const home = m.homeTeam.toString();
        const away = m.awayTeam.toString();

        let loser;
        if (m.homeScore > m.awayScore) {
            loser = away;
        } else if (m.awayScore > m.homeScore) {
            loser = home;
        } else {
            loser = seedOf.get(home) < seedOf.get(away) ? away : home;
        }
        losers.add(loser);
    }

    const advancing = aliveTeams.filter((t) => !losers.has(t.teamId.toString()));
    const eliminated = aliveTeams.filter((t) => losers.has(t.teamId.toString()));

    return { advancing, eliminated };
}

module.exports = {
    PLAYOFF_STRUCTURE,
    getPlayoffStructure,
    seedPlayoffRound,
    resolvePlayoffRound,
};