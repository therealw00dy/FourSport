// Tests for the NFL stats adapter, using real Sleeper stat lines from
// 2025 week 5 (test/fixtures/sleeperWeekStats.json) plus two made-up
// entries for cases that didn't show up in those real ones.

const { mapSleeperStatLine, pointsAllowedTier } = require("../../src/importers/nflStats");
const { computeFantasyPoints } = require("../../src/services/scoring");
const week = require("../fixtures/sleeperWeekStats.json");

const player = (id) => mapSleeperStatLine(week[id], { isDefense: false });
const defense = (id) => mapSleeperStatLine(week[id], { isDefense: true });
const points = (stats) => computeFantasyPoints("NFL", stats);

describe("players", () => {
    test("quarterback: passing and rushing map to the league's field names", () => {
        const stats = player("4046");
        expect(stats.passYards).toBe(318);
        expect(stats.passTD).toBe(1);
        expect(stats.interceptions).toBe(1);
        expect(stats.rushYards).toBe(60);
        expect(stats.rushTD).toBe(1);
        // League scoring takes 2 for an interception, so 1 less than Sleeper's 27.72
        expect(points(stats)).toBe(26.72);
    });

    test("kicker with only extra points", () => {
        const stats = player("4227");
        expect(stats.xpMade).toBe(4);
        expect(stats.xpMissed).toBe(0);
        expect(points(stats)).toBe(4);
    });

    test("a 50-59 yard field goal counts once, even though Sleeper also lists it under fgm_50p and fgm", () => {
        const stats = player("1945");
        expect(stats.fgLong).toBe(1);
        expect(stats.fgShort + stats.fgMed + stats.fgLong + stats.fgDeep).toBe(1);
        expect(stats.fgMissed).toBe(1);
        // 5 (50-59) - 1 (miss) + 1 (extra point)
        expect(points(stats)).toBe(5);
    });

    test("a 60+ yard field goal goes in the deep tier only", () => {
        const stats = player("8001");
        expect(stats.fgShort).toBe(1);
        expect(stats.fgMed).toBe(1);
        expect(stats.fgLong).toBe(0);
        expect(stats.fgDeep).toBe(1);
        // 3 + 4 + 6 + 3 extra points
        expect(points(stats)).toBe(16);
    });

    test("receiver: receiving, a fumble, and a 2-point catch count; a kick return TD doesn't", () => {
        const stats = player("9101");
        expect(stats.receptions).toBe(7);
        expect(stats.recYards).toBe(112);
        expect(stats.recTD).toBe(1);
        expect(stats.fumblesLost).toBe(1);
        expect(stats.twoPtConversions).toBe(1);
        // 7 + 11.2 + 6 + 0.4 - 2 + 2
        expect(points(stats)).toBe(24.6);
    });
});

describe("defenses", () => {
    test("real defense: sacks, takeaways, a 4th down stop, and 25 points allowed (21-27 tier)", () => {
        const stats = defense("KC");
        expect(stats.dstSack).toBe(3);
        expect(stats.dstInt).toBe(1);
        expect(stats.dstFumbleRec).toBe(1);
        expect(stats.dst4thStop).toBe(1);
        expect(stats.dstAllow_21_27).toBe(1);
        // Sleeper's `td: 4` is a combined total and must not become defensive TDs
        expect(stats.dstTD).toBe(0);
        expect(points(stats)).toBe(8);
    });

    test("a shutout (no pts_allow field, but the team played) gets the 0 points allowed tier", () => {
        const stats = defense("9201");
        expect(stats.dstAllow_0).toBe(1);
        expect(stats.dstTD).toBe(2);
        expect(stats.dstSafety).toBe(1);
        expect(stats.dstBlock).toBe(1);
        // 4 sacks + 4 (2 INT) + 12 (2 TD) + 2 (safety) + 2 (block) + 5 (shutout)
        expect(points(stats)).toBe(29);
    });

    test("a bye week (no stats at all) scores 0, not a shutout", () => {
        const stats = mapSleeperStatLine({}, { isDefense: true });
        expect(stats.dstAllow_0).toBe(undefined);
        expect(points(stats)).toBe(0);
    });
});

describe("pointsAllowedTier", () => {
    test("matches Sleeper's buckets, including the edges of each one", () => {
        expect(pointsAllowedTier(0)).toBe("dstAllow_0");
        expect(pointsAllowedTier(1)).toBe("dstAllow_1_6");
        expect(pointsAllowedTier(6)).toBe("dstAllow_1_6");
        expect(pointsAllowedTier(7)).toBe("dstAllow_7_13");
        expect(pointsAllowedTier(13)).toBe("dstAllow_7_13");
        expect(pointsAllowedTier(14)).toBe("dstAllow_14_20");
        expect(pointsAllowedTier(20)).toBe("dstAllow_14_20");
        expect(pointsAllowedTier(21)).toBe("dstAllow_21_27");
        expect(pointsAllowedTier(27)).toBe("dstAllow_21_27");
        expect(pointsAllowedTier(28)).toBe("dstAllow_28_34");
        expect(pointsAllowedTier(34)).toBe("dstAllow_28_34");
        expect(pointsAllowedTier(35)).toBe("dstAllow_35p");
        expect(pointsAllowedTier(52)).toBe("dstAllow_35p");
    });
});