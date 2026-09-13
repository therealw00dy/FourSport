// Playoff placement structure, byes dependent on amount of teams in league

const PLAYOFF_STRUCTURE = {
    6: { playoffTeams: 3, byes: 1 },
    8: { playoffTeams: 4, byes: 0 },
    10: { playoffTeams: 5, byes: 1 },
    12: { playoffTeams: 6, byes: 2 },
};

function getPlayoffStructure(leagueSize) {
    const structure = PLAYOFF_STRUCTURE[leagueSize];
    // Error if no defined structure, can change to allow awkward league sizes with more workaround and options
    if (!structure) {
        throw new Error('No playoff structure defined for $[leagueSize] team league');
    }
    return structure;
}

// Seed first round with best vs worst pairing, excluding seeded teams on bye
function seedFirstRound(standings, leagueSize) {
    const { playoffTeams, byes } = getPlayoffStructure(leagueSize);
    const field = standings.slice(0, playoffTeams);

    const byeTeams = field.slice(0, byes);
    const playing = field.slice(byes);

    const round1Matchups = [];
    for (let i = 0; i < Math.floor(playing.length / 2); i++) {
        round1Matchups.push([playing[i], playing[playing.length - 1 - i]]);
    }

    return { byeTeams, round1Matchups };
}

// For every round after 1, combine winners with bye teams, reseed same way
function seedNextRound(advancingTeams) {
    const sorted = [...advancingTeams].sort((a, b) => a.seed - b.seed);
    const matchups = [];
    for (let i = 0; i < Math.floor(sorted.length / 2); i++) {
        matchups.push([sorted[i], sorted[sorted.length - 1 - i]]);
    }

    return matchups;
}

module.exports = { getPlayoffStructure, seedFirstRound, seedNextRound, PLAYOFF_STRUCTURE }