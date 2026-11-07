// Saves players from importer into database

const Player = require("../models/Player");

async function importPlayers(sport, players) {
    // Empty result means API failed or changed
    // Stop to keep bad response from messing up every player
    if (!Array.isArray(players) || players.length === 0) {
        throw new Error(`No ${sport} players were returned, nothing is changed.`);
    }

    // Match player by sport + externalId
    // Update existing players, create new ones
    // fantasyTeam is only set when player is first created, so re-import never change's fantasy roster
    const operations = players.map((p) => ({
        updateOne: {
            filter: {sport, externalId: p.externalId },
            update: {
                $set: {
                    name: p.name,
                    position: p.position,
                    positions: p.positions ?? [p.position],
                    realTeam: p.realTeam,
                    active: true,
                },
                $setOnInsert: { fantasyTeam: null },
            },
            upsert: true,
        },
    }));

    const result = await Player.bulkWrite(operations);

    // Imported players missing from pull get marked inactive instead of deleted, in random fantasy roster cases
    // Players without an externalId are never touched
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