// Database fill and test to run through the full pipeline:
// 4 separate sport leagues (regular season + playoffs), then the
// overall winner by placement points.
//
// Run from backend/: node scripts/seedAndTest.js
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../src/db");

const Team = require("../src/models/Team");
const Player = require("../src/models/Player");
const PlayerScore = require("../src/models/PlayerScore");
const Matchup = require("../src/models/Matchup");
const League = require("../src/models/League");
const RosterSpot = require("../src/models/RosterSpot");

const { SPORTS_LIST, SPORT_SEASON_LENGTHS, OVERALL_SEASONS } = require("../src/config/leagueConfig");
const { computeFantasyPoints } = require("../src/services/scoring");
const { scoreMatchup } = require("../src/services/matchupScoring");
const { generateSportSchedule, generatePlayoffRound } = require("../src/services/scheduleGenerator");
const { computeSportStandings } = require("../src/services/standings");
const { getPlayoffStructure, resolvePlayoffRound } = require("../src/services/playoffSeeding");
const { computeFinalPlacement, computeOverallPlacementPoints } = require("../src/services/placements");

const OVERALL_YEAR = 2026; // must exist in OVERALL_SEASONS
const LEAGUE_SIZE = 6;     // must be a size playoffSeeding.js supports (6, 8, 10, 12)
const SEED_LEAGUE = "QuesoMen";

// Generation of each position for each team for each sport, summing to real roster sizes for full test attempt
const ROSTER_COUNTS = {
    NFL: { QB: 3, RB: 5, WR: 6, TE: 2, K: 2, DST: 2 },
    NBA: { PG: 3, SG: 3, SF: 3, PF: 3, C: 3 },
    MLB: { C: 2, "1B": 2, "2B": 2, "3B": 2, SS: 2, LF: 2, CF: 2, RF: 2, OF: 2, SP: 5, RP: 2 },
    NHL: { C: 5, LW: 4, RW: 4, D: 6, G: 5 },
};

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

// Deals real players onto teams by positions
// Returns null if any position doesn't have enough players for every team
function dealRealPlayers(pool, teams, counts) {
    const byPosition = {};
    for (const player of shuffle(pool)) {
        (byPosition[player.position] ??= []).push(player);
    }
    for (const [position, count] of Object.entries(counts)) {
        if ((byPosition[position]?.length ?? 0) < count * teams.length) return null;
    }
    const assignments = [];
    for (const team of teams) {
        for (const [position, count] of Object.entries(counts)) {
            for (let i = 0; i < count; i++) {
                assignments.push({ playerId: byPosition[position].pop()._id, teamId: team._id });
            }
        }
    }
    return assignments;
}

// Point generation for players of each type
function generateStats(sport, position) {
    if (sport === "NFL") {
        if (position === "QB") {
            return {
                passYards: randomInt(150, 350),
                passTD: randomInt(0, 4),
                interceptions: randomInt(0, 2),
                rushYards: randomInt(0, 30),
                rushTD: randomInt(0, 1),
            };
        }
        if (position === "RB") {
            return {
                rushYards: randomInt(20, 120),
                rushTD: randomInt(0, 3),
                receptions: randomInt(0, 6),
                recYards: randomInt(0, 60),
                fumblesLost: randomInt(0, 1),
            };
        }
        if (position === "WR") {
            return {
                receptions: randomInt(0, 10),
                recYards: randomInt(0, 150),
                recTD: randomInt(0, 3),
                rushYards: randomInt(0, 10),
                fumblesLost: randomInt(0, 1),
            };
        }
        if (position === "TE") {
            return {
                receptions: randomInt(0, 10),
                recYards: randomInt(0, 150),
                recTD: randomInt(0, 3),
                rushYards: randomInt(0, 10),
                fumblesLost: randomInt(0, 1),
            };
        }
        if (position === "K") {
            return {
                fgDeep: randomInt(0, 1),
                fgLong: randomInt(0, 1),
                fgMed: randomInt(0, 2),
                fgShort: randomInt(0, 3),
                fgMissed: randomInt(0, 1),
                xpMade: randomInt(0, 4),
                xpMissed: randomInt(0, 2),
            };
        }
        if (position === "DST") {
            const allowTiers = ["dstAllow_0", "dstAllow_1_6", "dstAllow_7_13", "dstAllow_14_20", "dstAllow_21_27", "dstAllow_28_34", "dstAllow_35p"];
            const tierHit = allowTiers[randomInt(0, allowTiers.length - 1)];
            return {
                dstSack: randomInt(0, 4),
                dstInt: randomInt(0, 2),
                dstFumbleRec: randomInt(0, 2),
                dstTD: randomInt(0, 1),
                dstBlock: randomInt(0, 1),
                [tierHit]: 1,
                dst4thStop: randomInt(0, 6),
            };
        }
    }

    if (sport === "NBA") {
        const fga = randomInt(5, 20);
        const fta = randomInt(0, 8);
        return {
            points: randomInt(5, 35),
            tpm: randomInt(0, 5),
            fga,
            fgm: randomInt(0, fga),
            fta,
            ftm: randomInt(0, fta),
            reb: randomInt(2, 15),
            ast: randomInt(1, 10),
            stl: randomInt(0, 3),
            blk: randomInt(0, 3),
            tov: randomInt(0, 5),
        };
    }

    if (sport === "MLB") {
        if (position === "SP") {
            return {
                innings: randomInt(4, 7),
                hitsAllowed: randomInt(2, 8),
                earnedRuns: randomInt(0, 5),
                walksIssued: randomInt(0, 3),
                strikeoutsThrown: randomInt(0, 3),
                wins: randomInt(0, 3),
                losses: randomInt(0, 3),
                saves: 0,
                holds: 0,
                runs: randomInt(0, 3),
                tb: randomInt(0, 6),
                rbi: randomInt(0, 4),
                walks: randomInt(0, 2),
                strikeouts: randomInt(0, 3),
                stolen: randomInt(0, 1),
            };
        }
        if (position === "RP") {
            return {
                innings: 1,
                hitsAllowed: randomInt(0, 3),
                earnedRuns: randomInt(0, 2),
                walksIssued: randomInt(0, 2),
                strikeoutsThrown: randomInt(0, 3),
                wins: 0,
                losses: 0,
                saves: randomInt(0, 1),
                holds: randomInt(0, 1),
                runs: randomInt(0, 3),
                tb: randomInt(0, 6),
                rbi: randomInt(0, 4),
                walks: randomInt(0, 2),
                strikeouts: randomInt(0, 3),
                stolen: randomInt(0, 1),
            };
        }
        return {
            runs: randomInt(0, 3),
            tb: randomInt(0, 6),
            rbi: randomInt(0, 4),
            walks: randomInt(0, 2),
            strikeouts: randomInt(0, 3),
            stolen: randomInt(0, 1),
        };
    }

    if (sport === "NHL") {
        if (position === "G") {
            return {
                wins: randomInt(0, 4),
                goalsAgainst: randomInt(0, 4),
                saves: randomInt(5, 20),
                shutouts: randomInt(0, 2),
                overtimeLosses: randomInt(0, 2),
            };
        }
        return {
            goals: randomInt(0, 2),
            assists: randomInt(0, 3),
            powerPlayPoints: randomInt(0, 1),
            shortHandPoints: 0,
            shotOnGoal: randomInt(1, 6),
            hits: randomInt(0, 4),
            block: randomInt(0, 3),
        };
    }

    return {};
}

async function main() {
    await connectDB();

    let league = await League.findOne({ name: SEED_LEAGUE });
    if (!league) league = await League.create({ name: SEED_LEAGUE });
    const inLeague = { league: league._id };

    console.log(`\n Connected. Wiping ${SEED_LEAGUE}'s teams, rosters, and matchups, plus all fake players and scores`);
    // Fake players are shared by every league, so any league's roster
    // spots for them have to go too, or they'd point at deleted players
    const fakeIds = await Player.find({ externalId: null }).distinct("_id");
    await Promise.all([
        Team.deleteMany(inLeague),
        Player.deleteMany({ _id: { $in: fakeIds } }),
        PlayerScore.deleteMany({}),
        Matchup.deleteMany(inLeague),
        RosterSpot.deleteMany({ $or: [inLeague, { player: { $in: fakeIds } }] }),
    ]);

    console.log(`\n Creating ${LEAGUE_SIZE} teams `);
    const teams = await Team.insertMany(
        Array.from({ length: LEAGUE_SIZE }, (_, i) => ({ league: league._id, name: `Team ${i + 1}`, owner: `Owner ${i + 1}` }))
    );
    const teamIds = teams.map((t) => t._id.toString());
    const teamName = (id) => teams.find((t) => t._id.toString() === id.toString()).name;

    console.log("\n Building rosters across all 4 sports ");
    // Every roster spot to create, as { playerId, teamId }
    const assignments = [];
    // Fake players to create, and the team each one goes to (same order)
    const fakeDocs = [];
    const fakeTeams = [];

    for (const [sport, counts] of Object.entries(ROSTER_COUNTS)) {
        const pool = await Player.find({ sport, externalId: { $ne: null }, active: true });
        const dealt = pool.length ? dealRealPlayers(pool, teams, counts) : null;

        if (dealt) {
            assignments.push(...dealt);
            console.log(` ${sport}: dealt ${dealt.length} real players, ${pool.length - dealt.length} left as free agents`);
        } else {
            for (const team of teams) {
                for (const [position, count] of Object.entries(counts)) {
                    for (let i = 0; i < count; i++) {
                        fakeDocs.push({ name: `${sport} ${position} #${i + 1} (${team.name})`, sport, position });
                        fakeTeams.push(team._id);
                    }
                }
            }
            console.log(` ${sport}: created fake players${pool.length ? " (not enough real players at every position)" : ""}`);
        }
    }

    // insertMany returns the new players in the same order as fakeDocs,
    // so fakeTeams[i] is the team for created[i]
    const created = fakeDocs.length ? await Player.insertMany(fakeDocs) : [];
    created.forEach((player, i) => assignments.push({ playerId: player._id, teamId: fakeTeams[i] }));

    await RosterSpot.insertMany(assignments.map(({ playerId, teamId }) => ({ ...inLeague, team: teamId, player: playerId })));
    const players = await Player.find({ _id: { $in: assignments.map((a) => a.playerId) } });
    console.log(` ${players.length} players on rosters`);

    const sportSeasons = OVERALL_SEASONS[OVERALL_YEAR];
    const sportPlacements = {};

    for (const sport of SPORTS_LIST) {
        const sportSeason = sportSeasons[sport];
        if (!sportSeason) {
            console.log(`\n ${sport} is not competed for in ${OVERALL_YEAR}, skipping`);
            continue;
        }

        const { regularSeasonWeeks, playoffWeeks } = SPORT_SEASON_LENGTHS[sport];
        const totalWeeks = regularSeasonWeeks + playoffWeeks;
        console.log(`\n===== ${sport} (${sportSeason}): ${regularSeasonWeeks} regular weeks + ${playoffWeeks} playoff weeks =====`);

        // Stats for every week of this sport, playoffs included
        const sportPlayers = players.filter((p) => p.sport === sport);
        const scoreDocs = [];
        for (let week = 1; week <= totalWeeks; week++) {
            for (const p of sportPlayers) {
                const rawStats = generateStats(sport, p.position);
                scoreDocs.push({
                    player: p._id,
                    sport,
                    sportSeason,
                    week,
                    rawStats,
                    fantasyPoints: computeFantasyPoints(sport, rawStats),
                });
            }
        }
        await PlayerScore.insertMany(scoreDocs);
        console.log(` Created ${scoreDocs.length} PlayerScore rows`);

        // Regular season
        await generateSportSchedule(teamIds, sport, sportSeason, regularSeasonWeeks, inLeague);
        const regularMatchups = await Matchup.find({ ...inLeague, sport, sportSeason, isPlayoff: false });
        for (const m of regularMatchups) {
            await scoreMatchup(m);
        }
        console.log(` Scored ${regularMatchups.length} regular season matchups`);

        const standings = await computeSportStandings(sport, sportSeason, inLeague);
        console.log(` Standings:`);
        standings.forEach((row) => {
            console.log(`   ${row.seed}. ${teamName(row.teamId)} - ${row.wins}-${row.losses}-${row.ties}, PF ${row.pointsFor}, PA ${row.pointsAgainst}`);
        });

        // Playoffs, one round per week
        const { playoffTeams } = getPlayoffStructure(LEAGUE_SIZE);
        let alive = standings.slice(0, playoffTeams).map((r) => ({ teamId: r.teamId, seed: r.seed }));
        const eliminatedRound = {};
        let round = 1;

        while (alive.length > 1) {
            if (round > playoffWeeks) {
                throw new Error(`${sport} playoffs need more than ${playoffWeeks} weeks`);
            }

            const week = regularSeasonWeeks + round;
            const { byes, matchups } = await generatePlayoffRound(sport, sportSeason, week, round, alive, inLeague);
            for (const m of matchups) {
                await scoreMatchup(m);
            }

            console.log(` Playoff round ${round} (week ${week}):`);
            byes.forEach((b) => console.log(`   (${b.seed}) ${teamName(b.teamId)} - bye`));
            matchups.forEach((m) => {
                console.log(`   ${teamName(m.homeTeam)} ${m.homeScore} vs ${teamName(m.awayTeam)} ${m.awayScore}`);
            });

            const { advancing, eliminated } = resolvePlayoffRound(alive, matchups);
            eliminated.forEach((t) => {
                eliminatedRound[t.teamId.toString()] = round;
            });

            alive = advancing;
            round++;
        }

        const championId = alive[0].teamId;
        console.log(` ${sport} champion: ${teamName(championId)}`);

        const placement = computeFinalPlacement(standings, { championId, eliminatedRound });
        sportPlacements[sport] = placement;
        console.log(` Final ${sport} placement: ${placement.map((p) => `${p.place}. ${teamName(p.teamId)}`).join(", ")}`);
    }

    console.log(`\n===== ${OVERALL_YEAR} overall (placement points) =====`);
    const overall = computeOverallPlacementPoints(sportPlacements, LEAGUE_SIZE);
    overall.forEach((row, i) => {
        const breakdown = Object.entries(row.bySport).map(([s, pts]) => `${s} ${pts}`).join(", ");
        console.log(`   ${i + 1}. ${teamName(row.teamId)} - ${row.total} pts (${breakdown})${row.tiedForFirst ? "  <- tied for 1st, pot split" : ""}`);
    });

    console.log("\n Done. Data should be inspectable in database. ");
}

main()
    .catch((err) => console.error("\nScript failed:", err))
    .finally(() => mongoose.connection.close());