// Final placement within each sport, and the overall winner from
// placement points. No database access, so this is unit-testable.

// Final order for one sport:
//   1. Champion
//   2. Other playoff teams, by how far they got (later elimination
//      ranks higher), ties broken by regular-season seed
//   3. Non-playoff teams, in regular-season standings order
//
// @param standings Array<{ teamId, seed }> regular season, sorted best first
// @param outcome { championId, eliminatedRound: { [teamId]: roundNumber } }
// @returns Array<{ teamId, place }>
function computeFinalPlacement(standings, { championId, eliminatedRound }) {
    const seedOf = new Map(standings.map((r) => [r.teamId.toString(), r.seed]));
    const champion = championId.toString();

    const eliminatedPlayoffTeams = Object.keys(eliminatedRound).sort(
        (a, b) => eliminatedRound[b] - eliminatedRound[a] || seedOf.get(a) - seedOf.get(b)
    );

    const playoffTeams = new Set([champion, ...eliminatedPlayoffTeams]);
    const nonPlayoffTeams = standings
        .map((r) => r.teamId.toString())
        .filter((id) => !playoffTeams.has(id));

    const order = [champion, ...eliminatedPlayoffTeams, ...nonPlayoffTeams];
    return order.map((teamId, i) => ({ teamId, place: i + 1 }));
}

// Placement points from the proposal: in an N-team league, 1st place
// earns N points, 2nd earns N-1, ..., last earns 1. Summed across
// every sport that was competed for that year.
//
// @param sportPlacements { NFL: [{ teamId, place }], NBA: [...], ... }
// @param leagueSize number of teams in the league
// @returns Array<{ teamId, total, bySport, tiedForFirst }> sorted best first
function computeOverallPlacementPoints(sportPlacements, leagueSize) {
    const totals = new Map();

    for (const [sport, placement] of Object.entries(sportPlacements)) {
        for (const { teamId, place } of placement) {
            const points = leagueSize - place + 1;
            const entry = totals.get(teamId) || { teamId, total: 0, bySport: {} };
            entry.bySport[sport] = points;
            entry.total += points;
            totals.set(teamId, entry);
        }
    }

    const rows = [...totals.values()].sort((a, b) => b.total - a.total);

    // Proposal: a tie for first splits the overall pot
    const topScore = rows.length ? rows[0].total : 0;
    const teamsAtTop = rows.filter((r) => r.total === topScore).length;
    rows.forEach((r) => {
        r.tiedForFirst = teamsAtTop > 1 && r.total === topScore;
    });

    return rows;
}

module.exports = { computeFinalPlacement, computeOverallPlacementPoints };