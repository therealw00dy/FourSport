// Test file for scoring.js
// Each test is described and with manually calculated results

const { computeFantasyPoints } = require("../../src/services/scoring");

describe("computeFantasyPoints", () => {
    describe("NFL", () => {
        test("Passing, rushing stat lines", () => {
            const stats = { passYards: 300, passTD: 3, interceptions: 1, rushYards: 20 };
            // 300 * 0.04 = 12, 3 * 4 = 12, 1 * -2 = -2, 20 * 0.1 = 2, == 24
            expect(computeFantasyPoints("NFL", stats)).toBe(24);
        });

        test("Rushing, receiving stat lines", () => {
            const stats = { rushYards: 100, rushTD: 2, receptions: 3, recYards: 250, recTD: 1 };
            // 10 + 12 + 3 + 25 + 6 = 56
            expect(computeFantasyPoints("NFL", stats)).toBe(56); 
        });

        test("Misc statlines", () => {
            const stats = { fumblesLost: 2, twoPtConversions: 2 };
            // -4 + 4 = 0
            expect(computeFantasyPoints("NFL", stats)).toBe(0); 
        });

        test("Kicking statlines", () => {
            const stats = { fgDeep: 1, fgLong: 1, fgMed: 1, fgShort: 1, fgMissed: 1, xpMade: 2, xpMissed: 1 };
            // 6 + 5 + 4 + 3 - 1 + 2 - 1 = 18
            expect(computeFantasyPoints("NFL", stats)).toBe(18); 
        });

        test("D/ST statlines", () => {
            const stats = { dstSack: 1, dstInt: 1, dstFumbleRec: 1, dstTD: 1, dstSafety: 1, dstBlock: 1, dstAllow_1_6: 1, dst4thStop: 1 };
            // 1 + 2 + 2 + 6 + 2 + 2 + 4 + 1 = 20
            expect(computeFantasyPoints("NFL", stats)).toBe(20); 
        });
    });

    test("NBA", () => {
            const stats = { points: 10, tpm: 2, fga: 3, fgm: 2, fta: 2, ftm: 1, reb: 2, ast: 2, stl: 1, blk: 1, tov: 1 };
            // 10 + 2 - 3 + 4 - 2 + 1 + 2 + 4 + 4 + 4 - 2 = 24
            expect(computeFantasyPoints("NBA", stats)).toBe(24); 
        });

    describe("MLB", () => {
        test("Hitting statlines", () => {
            const stats = { runs: 1, tb: 1, rbi: 1, walks: 1, strikeouts: 1, stolen: 1 };
            // 1 + 1 + 1 + 1 - 1 + 1 = 4
            expect(computeFantasyPoints("MLB", stats)).toBe(4); 
        });

        test("Pitching statlines", () => {
            const stats = { innings: 6, hitsAllowed: 1, earnedRuns: 1, holds: 1, walksIssued: 1, strikeoutsThrown: 1, wins: 1, losses: 1, saves: 1 };
            // 18 - 1 - 2 + 2 - 1 + 1 + 5 - 2 + 5 = 25
            expect(computeFantasyPoints("MLB", stats)).toBe(25); 
        });
    });

    describe("NHL", () => {
        test("Skating statlines", () => {
            const stats = { goals: 1, assists: 1, powerPlayPoints: 1, shortHandPoints: 1, shotOnGoal: 1, hits: 1, block: 1 };
            // 2 + 1 + 0.5 + 0.5 + 0.1 + 0.1 + 0.5 = 4.7
            expect(computeFantasyPoints("NHL", stats)).toBe(4.7); 
        });

        test("Goaltending statlines", () => {
            const stats = { wins: 1, goalsAgainst: 1, saves: 1, shutouts: 1, overtimeLosses: 1 };
            // 4 - 2 + 0.2 + 3 + 1 = 6.2
            expect(computeFantasyPoints("NHL", stats)).toBe(6.2); 
        });
    });

    test("Missing / undefined stats", () => {
        expect(computeFantasyPoints("NFL", {})).toBe(0);
        expect(computeFantasyPoints("NFL", undefined)).toBe(0);
    });
});