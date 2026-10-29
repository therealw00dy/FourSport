// Tests for final placement within a sport and the overall winner by
// placement points.

const {
    computeFinalPlacement,
    computeOverallPlacementPoints,
} = require("../../src/services/placements");

// Regular season standings A..F, seeds 1..6
const standings = ["A", "B", "C", "D", "E", "F"].map((id, i) => ({ teamId: id, seed: i + 1 }));

// Helper: turns a placement into "1:A 2:B ..." for easy comparison
function order(placement) {
    return placement.map((p) => `${p.place}:${p.teamId}`).join(" ");
}

describe("computeFinalPlacement", () => {
    test("champion 1st, final loser 2nd, earlier loser 3rd, then non-playoff teams by standings", () => {
        // 3 seed upsets 2 seed in round 1, then upsets 1 seed in the final
        const placement = computeFinalPlacement(standings, {
            championId: "C",
            eliminatedRound: { B: 1, A: 2 },
        });
        expect(order(placement)).toBe("1:C 2:A 3:B 4:D 5:E 6:F");
    });

    test("teams eliminated in the same round are ordered by regular season seed", () => {
        // 4-team bracket: C and D both lose in round 1
        const placement = computeFinalPlacement(standings, {
            championId: "A",
            eliminatedRound: { D: 1, C: 1, B: 2 },
        });
        expect(order(placement)).toBe("1:A 2:B 3:C 4:D 5:E 6:F");
    });

    test("every team gets exactly one place", () => {
        const placement = computeFinalPlacement(standings, {
            championId: "A",
            eliminatedRound: { C: 1, B: 2 },
        });
        const ids = new Set(placement.map((p) => p.teamId));
        expect(placement).toHaveLength(6);
        expect(ids.size).toBe(6);
    });
});

describe("computeOverallPlacementPoints", () => {
    const nfl = computeFinalPlacement(standings, { championId: "C", eliminatedRound: { B: 1, A: 2 } });
    const nba = computeFinalPlacement(standings, { championId: "A", eliminatedRound: { C: 1, B: 2 } });

    test("1st earns league-size points, last earns 1, summed across sports", () => {
        const overall = computeOverallPlacementPoints({ NFL: nfl, NBA: nba }, 6);

        expect(overall[0].teamId).toBe("A");
        expect(overall[0].total).toBe(11);
        expect(overall[0].bySport).toEqual({ NFL: 5, NBA: 6 });

        const last = overall[overall.length - 1];
        expect(last.teamId).toBe("F");
        expect(last.total).toBe(2);
    });

    test("results are sorted best total first", () => {
        const overall = computeOverallPlacementPoints({ NFL: nfl, NBA: nba }, 6);
        expect(overall.map((r) => r.teamId)).toEqual(["A", "C", "B", "D", "E", "F"]);
    });

    test("no tie flag when one team is clearly first", () => {
        const overall = computeOverallPlacementPoints({ NFL: nfl, NBA: nba }, 6);
        expect(overall.some((r) => r.tiedForFirst)).toBe(false);
    });

    test("a tie for 1st flags every tied team (pot split)", () => {
        const overall = computeOverallPlacementPoints({
            NFL: [{ teamId: "A", place: 1 }, { teamId: "B", place: 2 }],
            NBA: [{ teamId: "B", place: 1 }, { teamId: "A", place: 2 }],
        }, 2);
        expect(overall.map((r) => r.total)).toEqual([3, 3]);
        expect(overall.every((r) => r.tiedForFirst)).toBe(true);
    });

    test("only sports actually competed for count (e.g. year 1 with just NFL)", () => {
        const overall = computeOverallPlacementPoints({ NFL: nfl }, 6);
        expect(overall[0].teamId).toBe("C");
        expect(overall[0].total).toBe(6);
        expect(overall[0].bySport).toEqual({ NFL: 6 });
    });
});