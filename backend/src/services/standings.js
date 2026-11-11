// Regular-season W-L standings for ONE sport's league. Only scored
// (isFinal) regular-season games count; playoffs never affect seeding.

const Matchup = require("../models/Matchup");
const { leagueFilter } = require("../utils/leagueFilter");

// @param options.league limits the standings to one fantasy league
async function computeSportStandings(sport, sportSeason, { league }= {}) {
    const matchups = await Matchup.find({
        ...leagueFilter(league),
        sport,
        sportSeason,
        isPlayoff: false,
        isFinal: true,
    });

    const records = new Map(); // teamId -> { wins, losses, ties, pointsFor, pointsAgainst }

    function ensure(teamId) {
        const key = teamId.toString();
        if (!records.has(key)) {
            records.set(key, { wins: 0, losses: 0, ties: 0, pointsFor: 0, pointsAgainst: 0 });
        }
        return records.get(key);
    }

    for (const m of matchups) {
        const home = ensure(m.homeTeam);
        const away = ensure(m.awayTeam);

        home.pointsFor += m.homeScore;
        home.pointsAgainst += m.awayScore;
        away.pointsFor += m.awayScore;
        away.pointsAgainst += m.homeScore;

        if (m.homeScore > m.awayScore) {
            home.wins++;
            away.losses++;
        } else if (m.awayScore > m.homeScore) {
            away.wins++;
            home.losses++;
        } else {
            home.ties++;
            away.ties++;
        }
    }

    // Round once at the end to clear floating-point drift
    const rows = [...records.entries()].map(([teamId, record]) => ({
        teamId,
        ...record,
        pointsFor: Math.round(record.pointsFor * 100) / 100,
        pointsAgainst: Math.round(record.pointsAgainst * 100) / 100,
    }));

    // Win % first, then total points scored as the tiebreaker
    rows.sort((a, b) => {
        const aGames = a.wins + a.losses + a.ties;
        const bGames = b.wins + b.losses + b.ties;
        const aPct = aGames ? (a.wins + a.ties * 0.5) / aGames : 0;
        const bPct = bGames ? (b.wins + b.ties * 0.5) / bGames : 0;
        if (bPct !== aPct) {
            return bPct - aPct;
        }
        return b.pointsFor - a.pointsFor;
    });

    // Seed = final regular-season rank
    return rows.map((row, i) => ({ ...row, seed: i + 1 }));
}

module.exports = { computeSportStandings };