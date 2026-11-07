// Tests for nfl Sleeper import mapping using fixture in Sleeper's player list format (test/fixtures/sleeperPlayers.json)

const { mapSleeperPlayers, mapSleeperPlayer } = require("../../src/importers/nfl");
const fixture = require("../fixtures/sleeperPlayers.json");

describe("mapSleeperPlayers", () => {
    const players = mapSleeperPlayers(fixture);
    const byName = (name) => players.find((p) => p.name === name);

    test("keep only active players on a team at position the league uses", () => {
        expect(players.map((p) => p.name).sort()).toEqual([
            "Carolina Panthers",
            "Christian McCaffrey",
            "Derrick Henry",
            "Harrison Butker",
            "Patrick Mahomes",
            "Test Multiposition",
        ]);
    });

    test("skips free agents, inactive players, and positions the league doesn't use", () => {
        expect(byName("Free Agent")).toBe(undefined);
        expect(byName("Retired Receiver")).toBe(undefined);
        expect(byName("Cody Booth")).toBe(undefined);
        expect(byName("Eurndraus Bryant")).toBe(undefined);
    });
 
    test("builds the player shape the importer saves", () => {
        expect(byName("Patrick Mahomes")).toEqual({
            externalId: "4046",
            name: "Patrick Mahomes",
            position: "QB",
            positions: ["QB"],
            realTeam: "KC",
        });
    });
 
    test("team defenses become DST and get a name from first + last", () => {
        expect(byName("Carolina Panthers")).toEqual({
            externalId: "CAR",
            name: "Carolina Panthers",
            position: "DST",
            positions: ["DST"],
            realTeam: "CAR",
        });
    });
 
    test("players listed at more than one fantasy position keep all of them", () => {
        const player = byName("Test Multiposition");
        expect(player.position).toBe("TE");
        expect(player.positions).toEqual(["QB", "TE"]);
    });
});
 
describe("mapSleeperPlayer", () => {
    test("returns null for an entry with no player_id", () => {
        expect(mapSleeperPlayer({ position: "QB", team: "KC", active: true })).toBe(null);
    });
 
    test("an empty or missing response maps to no players", () => {
        expect(mapSleeperPlayers({})).toEqual([]);
        expect(mapSleeperPlayers(null)).toEqual([]);
    });
});