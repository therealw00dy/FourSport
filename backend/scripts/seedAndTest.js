// Database fill and test to run through the full pipeline
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../src/db");

const Team = require("../src/models/Team");
const Player = require("../src/models/Player");
const PlayerScore = require("../src/models/PlayerScore");
const Matchup = require("../src/models/Matchup");

const { computeTeamWeekScore } = require("../src/services/matchupScoring");
const { generateSeasonSchedule } = require("../src/services/scheduleGenerator");
const { computeOverallStandings } = require("../src/services/standings");
const { seedFirstRound } = require("../src/services/playoffSeeding");
const { computeFantasyPoints } = require("../src/services/scoring");

const SEASON = 2026;
const TEAM_COUNT = 6; // Smallest size we are set for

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
            const allowTiers = ["dstAllow_0", "dstAllow_1_6", "dstAllow_7_13", "dstAllow_14_17", "dstAllow_18_27", "dstAllow_28_34", "dstAllow_35_45", "dstAllow_46"];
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

// Wipe database before building items
async function main() {
    await connectDB();
    console.log("\n Connected. Wiping Team, Player, PlayerScore, Matchup ");
    await Promise.all([
        Team.deleteMany({}),
        Player.deleteMany({}),
        PlayerScore.deleteMany({}),
        Matchup.deleteMany({}),
    ]);

    console.log(`\n Creating ${TEAM_COUNT} teams `);
    const teams = await Team.insertMany(
        Array.from({ length: TEAM_COUNT }, (_, i) => ({ name: `Team ${i + 1}`, owner: `Owner ${i + 1}` }))
    );
    teams.forEach((t) => console.log(` ${t.name} (${t._id})`));

    console.log("\n Building rosters across all 4 sports ");
    const playerDocs = [];
    for (const team of teams) {
        for (const [sport, counts] of Object.entries(ROSTER_COUNTS)) {
            for (const [position, count] of Object.entries(counts)) {
                for (let i = 0; i < count; i++) {
                    playerDocs.push({
                        name: `${sport} ${position} #${i + 1} (${team.name})`,
                        sport,
                        position,
                        fantasyTeam: team._id,
                    });
                }
            }
        }
    }
    const players = await Player.insertMany(playerDocs);
    console.log(` Created ${players.length} players (${players.length / teams.length} per team)`);

    console.log("\n Generating week 1 stat lines for every player ");
    const scoreDocs = players.map((p) => {
        const rawStats = generateStats(p.sport, p.position);
        return {
            player: p._id,
            sport: p.sport,
            week: 1,
            season: SEASON,
            rawStats,
            fantasyPoints: computeFantasyPoints(p.sport, rawStats),
        }
    });
    await PlayerScore.insertMany(scoreDocs);
    console.log(` Created ${scoreDocs.length} PlayerScore rows for week 1`);

    console.log("\n Generating the season schedule ");
    await generateSeasonSchedule(teams.map((t) => t._id), SEASON);
    const week1Matchups = await Matchup.find({ season: SEASON, week: 1});
    console.log(` Full schedule generated. Week 1 has ${week1Matchups.length} matchup(s):`);
    for (const m of week1Matchups) {
        const home = teams.find((t) => t._id.equals(m.homeTeam));
        const away = teams.find((t) => t._id.equals(m.awayTeam));
        console.log(`   ${home.name} vs ${away.name}`);
    }

    console.log("\n Scoring week 1 ");
    for (const m of week1Matchups) {
        const home = await computeTeamWeekScore(m.homeTeam, 1, SEASON);
        const away = await computeTeamWeekScore(m.awayTeam, 1, SEASON);
        m.homeBreakdown = home.breakdown;
        m.awayBreakdown = away.breakdown;
        m.homeScore = home.total;
        m.awayScore = away.total;
        await m.save();

        const homeTeam = teams.find((t) => t._id.equals(m.homeTeam));
        const awayTeam = teams.find((t) => t._id.equals(m.awayTeam));
        console.log(`\n ${homeTeam.name}: ${home.total} pts`, home.breakdown);
        console.log(` ${awayTeam.name}: ${away.total} pts`, away.breakdown);
    }

    console.log("\n Standings after week 1 ");
    const standings = await computeOverallStandings(SEASON, 1);
    standings.forEach((row, i) => {
        const team = teams.find((t) => t._id.equals(row.teamId));
        console.log(` ${i + 1}. ${team.name} - ${row.wins}-${row.losses}-${row.ties}, ` + `PF ${row.pointsFor}, PA ${row.pointsAgainst} `);
    });

    console.log("\n Playoff seeding test ");
    const seededStandings = standings.map((row, i) => ({ teamId: row.teamId, seed: i + 1 }));
    const { byeTeams, round1Matchups } = seedFirstRound(seededStandings, TEAM_COUNT);
    console.log(" Bye teams:", byeTeams.map((t) => teams.find((tm) => tm._id.equals(t.teamId)).name));
    console.log(" Round 1:", round1Matchups.map(([a, b]) => [
        teams.find((t) => t._id.equals(a.teamId)).name,
        teams.find((t) => t._id.equals(b.teamId)).name,
    ]));

    console.log("\n Done. Data should be inspectable in database. ");
}

main()
    .catch((err) => console.error("\nScript failed:", err))
    .finally(() => mongoose.connection.close());