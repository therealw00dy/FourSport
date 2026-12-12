// Saves players from any sport's importer into the database.
//
// Every importer (src/importers/*.js) returns the same shape:
//   { externalId, name, position, positions, realTeam }
// so this one function works for every sport.

const Player = require("../models/Player");

async function importPlayers(sport, players) {
    // An empty result almost always means the API failed or changed.
    // Stopping here keeps one bad response from marking every player
    // in the sport inactive.
    if (!Array.isArray(players) || players.length === 0) {
        throw new Error(`No ${sport} players were returned, so nothing was changed.`);
    }

    // Match each player by sport + externalId: update existing players,
    // create new ones. Fantasy rosters live in RosterSpot, so
    // re-importing never changes anyone's fantasy roster.
    const operations = players.map((p) => ({
        updateOne: {
            filter: { sport, externalId: p.externalId },
            update: {
                $set: {
                    name: p.name,
                    position: p.position,
                    positions: p.positions ?? [p.position],
                    realTeam: p.realTeam,
                    active: true,
                },
            },
            upsert: true,
        },
    }));

    const result = await Player.bulkWrite(operations);

    // Imported players missing from this pull (retired, released, cut)
    // get marked inactive instead of deleted, since they may still be
    // on a fantasy roster. Players without an externalId (like seed
    // data) are never touched.
    const importedIds = players.map((p) => p.externalId);
    const deactivated = await Player.updateMany(
        { sport, active: true, externalId: { $exists: true, $ne: null, $nin: importedIds } },
        { active: false }
    );

    return {
        sport,
        received: players.length,
        created: result.upsertedCount,
        updated: result.modifiedCount,
        deactivated: deactivated.modifiedCount,
    };
}

module.exports = { importPlayers };
