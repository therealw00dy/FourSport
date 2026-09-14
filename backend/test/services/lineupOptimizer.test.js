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

        test("Leave empty slot if no eligible player - no crash", () => {
            const noKicker = roster.filter((p) => p.playerId !== "K1");
            const result = getOptimalLineup("NFL", noKicker);
            const kSlot = result.starters.find((s) => s.slot === "K");
            expect(kSlot.player).toBeNull();
            expect(kSlot.points).toBe(0);
        });
    });

    describe("NBA", () => {
        const roster = [
            { playerId: "PG1", position: "PG", points: 30 },
            { playerId: "PG2", position: "PG", points: 20 },
            { playerId: "SG1", position: "SG", points: 28 },
            { playerId: "SG2", position: "SG", points: 10 },
            { playerId: "SF1", position: "SF", points: 25 },
            { playerId: "SF2", position: "SF", points: 15 },
            { playerId: "PF1", position: "PF", points: 22 },
            { playerId: "PF2", position: "PF", points: 12 },
            { playerId: "C1", position: "C", points: 20 },
            { playerId: "C2", position: "C", points: 18 },
            { playerId: "C3", position: "C", points: 16 },
        ];

        test("Center should take precedence in utility section", () => {
            const result = getOptimalLineup("NBA", roster);
            const slotFor = (id) => result.starters.find((s) => s.player?.playerId === id)?.slot;

            expect(slotFor("C3")).toBe("U");
            expect(result.bench.map((p) => p.playerId).sort()).toEqual(["PF2", "SG2"]);
            expect(result.totalPoints).toBe(194);
        });
    });

    describe("MLB", () => {
        const roster = [
            { playerId: "C1", position: "C", points: 10 },
            { playerId: "1B1", position: "1B", points: 12 },
            { playerId: "2B1", position: "2B", points: 11 },
            { playerId: "3B1", position: "3B", points: 13 },
            { playerId: "SS1", position: "SS", points: 14 }, // only IN-eligible, not a dedicated slot
            { playerId: "LF1", position: "LF", points: 9 },
            { playerId: "RF1", position: "RF", points: 8 },
            { playerId: "CF1", position: "CF", points: 15 },
            { playerId: "OF1", position: "OF", points: 7 }, // generic OF, only fits the OF slot
            { playerId: "SP1", position: "SP", points: 20 },
            { playerId: "SP2", position: "SP", points: 18 },
            { playerId: "SP3", position: "SP", points: 16 },
            { playerId: "SP4", position: "SP", points: 14 },
            { playerId: "SP5", position: "SP", points: 12 }, // 5th SP, should land in FP
            { playerId: "RP1", position: "RP", points: 10 },
            { playerId: "RP2", position: "RP", points: 9 },
            { playerId: "RP3", position: "RP", points: 8 },
        ];

        test("Correct overlap resolve in flex slots and utility left open due to lack of players", () => {     
            const result = getOptimalLineup("MLB", roster);
            const slotFor = (id) => result.starters.find((s) => s.player?.playerId === id)?.slot;

            expect(slotFor("SS1")).toBe("IN");
            expect(slotFor("OF1")).toBe("OF");
            expect(slotFor("SP5")).toBe("FP");
            const uSlot = result.starters.find((s) => s.slot === "U");
            expect(uSlot.player).toBeNull(); // No players left to fill slots, should leave empty
            expect(result.bench.map((p) => p.playerId)).toEqual(["RP3"]);
            expect(result.totalPoints).toBe(198);
        });
    });

    describe("NHL", () => {
        const roster = [
            { playerId: "C1", position: "C", points: 10 }, 
            { playerId: "C2", position: "C", points: 9 },
            { playerId: "C3", position: "C", points: 8 }, 
            { playerId: "C4", position: "C", points: 15 },
            { playerId: "LW1", position: "LW", points: 7 }, 
            { playerId: "LW2", position: "LW", points: 6 }, 
            { playerId: "LW3", position: "LW", points: 5 },
            { playerId: "RW1", position: "RW", points: 7 }, 
            { playerId: "RW2", position: "RW", points: 6 }, 
            { playerId: "RW3", position: "RW", points: 5 },
            { playerId: "D1", position: "D", points: 4 }, 
            { playerId: "D2", position: "D", points: 4 },
            { playerId: "D3", position: "D", points: 4 }, 
            { playerId: "D4", position: "D", points: 4 },
            { playerId: "G1", position: "G", points: 20 }, 
            { playerId: "G2", position: "G", points: 18 },
            { playerId: "G3", position: "G", points: 16 }, // 3rd goalie, only 2 G slots
        ];

        test("Goalies should only fill 2 goalie spots and other should stay on bench", () => {
            const result = getOptimalLineup("NHL", roster);
            const slotFor = (id) => result.starters.find((s) => s.player?.playerId === id)?.slot;

            expect(slotFor("G1")).toBe("G");
            expect(slotFor("G2")).toBe("G");
            expect(slotFor("C4")).toBe("C");
            expect(slotFor("C3")).toBe("FLX");
            expect(result.bench.map((p) => p.playerId)).toEqual(["G3"]);
            expect(result.totalPoints).toBe(132);
        });
    });
});