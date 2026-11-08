// Saves week of real stats as PlayerScore rows for any sport
// Each sport's adapter provides raw stats keyed by player id

const Player = require("../models/Player");
const PlayerScore = require("../models/PlayerScore");
const { computeFantasyPoints } = require("./scoring");

// @param statsByExternalId { [externalId]: one player's raw stats from the source }
// @param mapStatLine (rawStats, player) -> stats in this league's field names
async function importWeekStats({ sport, sportSeason, week, statsByExternalId, mapStatLine }) {
    const players = await Player.find({ sport, externalId: { $ne: null } });
    if (players.length === 0) {
        throw new Error(`No imported ${sport} players yet. Run player import first.`);
    }

    const operations = [];
    const playersWithStats = [];

    for (const player of players) {
        const sourceStats = statsByExternalId[player.externalId];
        if (!sourceStats) continue; // didn't play this week

        const rawStats = mapStatLine(sourceStats, player);
        operations.push({
            updateOne: {
                filter: { player: player._id, sportSeason, week },
                update: {
                    $set: {
                        sport,
                        rawStats,
                        fantasyPoints: computeFantasyPoints(sport, rawStats),
                    },
                },
                upsert: true,
            },
        });
        playersWithStats.push(player._id);
    }

    // Matching nobody almost always means wrong season / wekk or changed API, stop before touching
    if (operations.length === 0) {
        throw new Error(`No ${sport} stats matched any imported player for week ${week}, so nothing was changed`);
    }

    await PlayerScore.bulkWrite(operations);

    // Imported players who have a score saved for this week but no stats
    // in this pull lose it, so re-importing after a stat correction (or
    // over fake seed scores) leaves only real numbers. Players without an
    // externalId, like fake seed players, are never touched.
    const removed = await PlayerScore.deleteMany({
        sportSeason,
        week,
        player: { $in: players.map((p) => p._id), $nin: playersWithStats },
    });

    return {
        week,
        scored: operations.length,
        noStats: players.length - operations.length,
        removed: removed.deletedCount,
    };
}

module.exports = { importWeekStats };