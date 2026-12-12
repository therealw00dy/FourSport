// Shared by scripts that work on one league.
//
// Scripts accept --league with a league's name or id:
//   node scripts/replaySeason.js NFL NFL-2026 --league "QuesoMen"
// Without --league, the only league is used automatically. If there are
// several, the script asks you to pick one.

const mongoose = require("mongoose");
const League = require("../../src/models/League");

// Pulls "--league <value>" out of the command-line arguments and returns
// the value plus the remaining arguments (so positions like <sport> stay put)
function takeLeagueFlag(args) {
    const i = args.indexOf("--league");
    if (i === -1) return { leagueArg: null, rest: args };

    const leagueArg = args[i + 1];
    if (!leagueArg) throw new Error("--league needs a league name or id after it");

    return { leagueArg, rest: [...args.slice(0, i), ...args.slice(i + 2)] };
}

async function resolveLeague(leagueArg) {
    if (leagueArg) {
        const byId = mongoose.isValidObjectId(leagueArg) ? await League.findById(leagueArg) : null;
        const league = byId || (await League.findOne({ name: leagueArg }));
        if (!league) throw new Error(`No league found with the name or id "${leagueArg}"`);
        return league;
    }

    const leagues = await League.find();
    if (leagues.length === 1) return leagues[0];
    if (leagues.length === 0) {
        throw new Error("No leagues exist yet. Create one on the site or run the seed script first.");
    }
    const names = leagues.map((l) => `"${l.name}"`).join(", ");
    throw new Error(`There are ${leagues.length} leagues, so pick one with --league: ${names}`);
}

module.exports = { takeLeagueFlag, resolveLeague };
