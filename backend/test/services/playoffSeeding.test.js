// Tests for playoff bracket logic: field size, round seeding with
// byes, and resolving who advances from a round.

const {
    getPlayoffStructure,
    seedPlayoffRound,
    resolvePlayoffRound,
} = require("../../src/services/playoffSeeding");

// Helper: builds teams T1..Tn with seeds 1..n
function makeTeams(n) {
    return Array.from({ length: n }, (_, i) => ({ teamId: `T${i + 1}`, seed: i + 1 }));
}

// Helper: turns pairs into readable "2v3" strings
function pairSeeds(pairs) {
    return pairs.map(([a, b]) => `${a.seed}v${b.seed}`);
}

describe("getPlayoffStructure", () => {
    test("returns the proposal's playoff field size for each league size", () => {
        expect(getPlayoffStructure(6).playoffTeams).toBe(3);
        expect(getPlayoffStructure(8).playoffTeams).toBe(4);
        expect(getPlayoffStructure(10).playoffTeams).toBe(5);
        expect(getPlayoffStructure(12).playoffTeams).toBe(6);
    });

    test("throws for a league size with no defined structure", () => {
        expect(() => getPlayoffStructure(7)).toThrow(/No playoff structure defined/);
    });
});

describe("seedPlayoffRound", () => {
    test("3 teams (6-team league): top seed gets a bye, 2 plays 3", () => {
        const { byes, pairs } = seedPlayoffRound(makeTeams(3));
        expect(byes.map((t) => t.seed)).toEqual([1]);
        expect(pairSeeds(pairs)).toEqual(["2v3"]);
    });

    test("4 teams (8-team league): no byes, 1v4 and 2v3", () => {
        const { byes, pairs } = seedPlayoffRound(makeTeams(4));
        expect(byes).toHaveLength(0);
        expect(pairSeeds(pairs)).toEqual(["1v4", "2v3"]);
    });

    test("5 teams (10-team league): top 3 get byes, 4 plays 5", () => {
        const { byes, pairs } = seedPlayoffRound(makeTeams(5));
        expect(byes.map((t) => t.seed)).toEqual([1, 2, 3]);
        expect(pairSeeds(pairs)).toEqual(["4v5"]);
    });

    test("6 teams (12-team league): top 2 get byes, 3v6 and 4v5", () => {
        const { byes, pairs } = seedPlayoffRound(makeTeams(6));
        expect(byes.map((t) => t.seed)).toEqual([1, 2]);
        expect(pairSeeds(pairs)).toEqual(["3v6", "4v5"]);
    });

    test("reseeds by original seed even if teams arrive out of order", () => {
        // e.g. round 2 of a 10-team league: seeds 1, 2, 3 plus the 4/5 winner (seed 5)
        const alive = [
            { teamId: "T5", seed: 5 },
            { teamId: "T2", seed: 2 },
            { teamId: "T1", seed: 1 },
            { teamId: "T3", seed: 3 },
        ];
        const { pairs } = seedPlayoffRound(alive);
        expect(pairSeeds(pairs)).toEqual(["1v5", "2v3"]);
    });

    test("one team left means no games (bracket is finished)", () => {
        const { byes, pairs } = seedPlayoffRound(makeTeams(1));
        expect(byes).toHaveLength(1);
        expect(pairs).toHaveLength(0);
    });
});

describe("resolvePlayoffRound", () => {
    const alive = [
        { teamId: "A", seed: 1 },
        { teamId: "B", seed: 2 },
        { teamId: "C", seed: 3 },
        { teamId: "D", seed: 4 },
    ];

    test("higher score advances, including an upset by the lower seed", () => {
        const scored = [
            { homeTeam: "A", awayTeam: "D", homeScore: 80, awayScore: 95 }, // 4 seed upsets 1 seed
            { homeTeam: "B", awayTeam: "C", homeScore: 110, awayScore: 90 },
        ];
        const { advancing, eliminated } = resolvePlayoffRound(alive, scored);
        expect(advancing.map((t) => t.teamId)).toEqual(["B", "D"]);
        expect(eliminated.map((t) => t.teamId)).toEqual(["A", "C"]);
    });

    test("an exact tie goes to the better (lower) seed", () => {
        const scored = [{ homeTeam: "B", awayTeam: "C", homeScore: 100, awayScore: 100 }];
        const { advancing, eliminated } = resolvePlayoffRound(alive.slice(1, 3), scored);
        expect(advancing.map((t) => t.teamId)).toEqual(["B"]);
        expect(eliminated.map((t) => t.teamId)).toEqual(["C"]);
    });

    test("teams on a bye advance without playing", () => {
        const threeAlive = alive.slice(0, 3); // A has the bye, B plays C
        const scored = [{ homeTeam: "B", awayTeam: "C", homeScore: 70, awayScore: 85 }];
        const { advancing } = resolvePlayoffRound(threeAlive, scored);
        expect(advancing.map((t) => t.teamId)).toEqual(["A", "C"]);
    });
});

describe("full bracket", () => {
    test("every supported league size crowns one champion within 3 playoff weeks", () => {
        for (const size of [6, 8, 10, 12]) {
            const { playoffTeams } = getPlayoffStructure(size);
            let alive = makeTeams(playoffTeams);
            let rounds = 0;

            while (alive.length > 1) {
                const { pairs } = seedPlayoffRound(alive);
                // better seed always wins, just to walk the bracket
                const scored = pairs.map(([a, b]) => ({
                    homeTeam: a.teamId, awayTeam: b.teamId, homeScore: 100, awayScore: 90,
                }));
                alive = resolvePlayoffRound(alive, scored).advancing;
                rounds++;
            }

            expect(alive).toHaveLength(1);
            expect(rounds).toBeLessThanOrEqual(3);
        }
    });
});