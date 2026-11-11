// Replay one sport's whole season from the stats already in the DB
// Rebuilds schedule, scores every regular season week, then plays out playoffs round by round
// Run from backend/: node scripts/replaySeason.js <sport> <sportSeason> (NFL NFL-2026)
// Clears and rebuilds sport season's matchups. Player scores and rosters aren't touched
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../src/db");

const Team = require("../src/models/Team");
const Matchup = require("../src/models/Matchup");
const PlayerScore = require("../src/models/PlayerScore");

const { SPORT_SEASON_LENGTHS } = require("../src/config/leagueConfig");
const { generateSportSchedule, generatePlayoffRound } = require("../src/services/scheduleGenerator");
const { scoreMatchup } = require("../src/services/matchupScoring");
const { computeSportStandings } = require("../src/services/standings");
const { getPlayoffStructure } = require("../src/services/playoffSeeding");
const { getPlayoffState } = require("../src/services/playoffState");
const { computeFinalPlacement } = require("../src/services/placements");
const { takeLeagueFlag, resolveLeague } = require("./lib/resolveLeague");

async function main() {
    const { leagueArg, rest } = takeLeagueFlag(process.argv.slice(2));
    const [sportArg, sportSeason] = rest;
    const sport = (sportArg || "").toUpperCase();

    if (!SPORT_SEASON_LENGTHS[sport] || !sportSeason) {
        console.log("Usage: node scripts/replaySeason.js <sport> <sportSeason> [--league <name or id>");
        console.log("Example: node scripts/replaySeason.js NFL NFL-2026");
        return;
    }

    await connectDB();
    const league = await resolveLeague(leagueArg);
    const inLeague = { league: league._id };

    const { regularSeasonWeeks, playoffWeeks } = SPORT_SEASON_LENGTHS[sport];

    const teams = await Team.find(inLeague);
    const nameOf = (id) => teams.find((t) => t._id.toString() === id.toString())?.name ?? "Unknown team";

    // Fails early with clear message if league size has no playoff format
    const { playoffTeams } = getPlayoffStructure(teams.length);

    // Without stats every score would be 0, so check before deleting
    const statCount = await PlayerScore.countDocuments({ sport, sportSeason });
    if (statCount === 0) {
        console.log(`No ${sportSeason} player scores found. Import stats first, then replay.`);
        return;
    }

    console.log(`\n===== Replaying ${sportSeason}: ${teams.length} teams, ${regularSeasonWeeks} regular weeks + ${playoffWeeks} playoff weeks =====`);

    // 1. Clear old schedule and build a fresh one
    const { deletedCount } = await Matchup.deleteMany({ ...inLeague, sport, sportSeason });
    console.log(`\nCleared ${deletedCount} old matchups`);

    await generateSportSchedule(teams.map((t) => t._id), sport, sportSeason, regularSeasonWeeks, inLeague);

    // 2. Score the regular season week by week
    const regular = await Matchup.find({ ...inLeague, sport, sportSeason, isPlayoff: false }).sort({ week: 1});
    for (const matchup of regular) {
        await scoreMatchup(matchup);
    }
    console.log(`Scored ${regular.length} regular season matchups`);

    // 3. Standings
    const standings = await computeSportStandings(sport, sportSeason, inLeague);
    console.log(`\nStandings (top ${playoffTeams} make the playoffs):`);
    for (const row of standings) {
        const record = `${row.wins}-${row.losses}${row.ties ? `-${row.ties}` : ""}`;
        const cutoff = row.seed === playoffTeams ? "\n ----------" : "";
        console.log(`   ${row.seed}. ${nameOf(row.teamId)}  ${record}  PF ${row.pointsFor}${cutoff}`);
    }

    // 4. Playoffs, one round per week, reading the bracket back from database the same way the playoffs/next route does
    let round = 1;
    while (true) {
        const { state } = await getPlayoffState(sport, sportSeason, inLeague);
        if (state.complete) break;

        if (round > playoffWeeks) {
            throw new Error(`${sport} playoffs need more than the ${playoffWeeks} configured playoff weeks`);
        }

        const week = regularSeasonWeeks + round;
        const { byes, matchups } = await generatePlayoffRound(sport, sportSeason, week, round, state.alive, inLeague);
        for (const matchup of matchups) {
            await scoreMatchup(matchup);
        }

        console.log(`\nPlayoff round ${round} (week ${week}):`);
        for (const bye of byes) {
            console.log(`   (${bye.seed}) ${nameOf(bye.teamId)}: bye`);
        }
        for (const m of matchups) {
            console.log(`   ${nameOf(m.homeTeam)} ${m.homeScore}  vs  ${nameOf(m.awayTeam)} ${m.awayScore}`);
        }

        round++;
    }

    // 5. Champion and final placement
    const { state } = await getPlayoffState(sport, sportSeason, inLeague);
    const placement = computeFinalPlacement(standings, {
        championId: state.championId,
        eliminatedRound: state.eliminatedRound,
    });

    console.log(`\n${sportSeason} champion: ${nameOf(state.championId)}`);
    console.log("\nFinal placement:");
    for (const p of placement) {
        console.log(`   ${p.place}. ${nameOf(p.teamId)}`);
    }
    console.log("");
}

main()
    .catch((err) => console.error("\nReplay failed:", err.message))
    .finally(() => mongoose.connection.close());