// Testing for lineupOptimizer.js

const { getOptimalLineup } = require("../../src/services/lineupOptimizer");

describe("getOptimalLineup", () => {
    describe("NFL", () => {
        const roster = [
            { playerId: "QB1", position: "QB", points: 20 },
            { playerId: "QB2", position: "QB", points: 15 },
            { playerId: "RB1", position: "RB", points: 18 },
            { playerId: "RB2", position: "RB", points: 12 },
            { playerId: "RB3", position: "RB", points: 8 },
            { playerId: "WR1", position: "WR", points: 22 },
            { playerId: "WR2", position: "WR", points: 14 },
            { playerId: "WR3", position: "WR", points: 10 },
            { playerId: "TE1", position: "TE", points: 10 },
            { playerId: "K1", position: "K", points: 9 },
            { playerId: "DST1", position: "DST", points: 6 },
        ];

        test("FLEX and SUPERFLEX fill with best remaining eligible", () => {
            const result = getOptimalLineup("NFL", roster);
            const slotFor = (id) => result.starters.find((s) => s.player?.playerId === id)?.slot;

            expect(slotFor("WR3")).toBe("FLEX");
            expect(slotFor("QB2")).toBe("SUPERFLEX");
            expect(result.bench.map((p) => p.playerId)).toEqual(["RB3"]);
            expect(result.totalPoints).toBe(136);
        });
    });
});