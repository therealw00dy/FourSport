// NFL player adapter from Sleeper API

// Test to make Sleeper's player list into player shape for FourSport

const PLAYERS_URL = "https://api.sleeper.app/v1/players/nfl";

// Sleeper positions -> FourSport positions
// Skipping unused positions in league
const POSITION_MAP = {
    QB: "QB",
    RB: "RB",
    WR: "WR",
    TE: "TE",
    K: "K",
    DEF: "DST", // Defense & special teams
};

// Entry from Sleeper's player list.
// Returns null for anyone that league cannot use
function mapSleeperPlayer(raw) {
    const position = POSITION_MAP[raw.position];
    if (!position || !raw.player_id) return null;
    if (raw.active !== true || !raw.team) return null;

    // Some players are listed at multiple positions, this is to keep the one that is used in the league
    const positions = (raw.fantasy_positions ?? [])
        .map((p) => POSITION_MAP[p])
        .filter(Boolean);

    // Team defenses have different naming structure, split first and last
    const name = raw.full_name || `${raw.first_name ?? ""} ${raw.last_name ?? ""}`.trim();

    return {
        externalId: String(raw.player_id),
        name,
        position,
        positions: positions.length ? [...new Set(positions)] : [position],
        realTeam: raw.team,
    };
}

// Sleeper returns object keyed by player id and not an array
function mapSleeperPlayers(playersById) {
    return Object.values(playersById ?? {})
        .map(mapSleeperPlayer)
        .filter(Boolean);
}

async function fetchNflPlayers({ log = console.log } = {}) {
    const res = await fetch(PLAYERS_URL, {
        headers: { "User-Agent": "FourSport fantasy league (personal project)" },
    });
    if (!res.ok) {
        throw new Error(`Sleeper returned ${res.status} for ${PLAYERS_URL}`);
    }

    const playersById = await res.json();
    log(`Sleeper returned ${Object.keys(playersById).length} total entries`);

    const players = mapSleeperPlayers(playersById);
    log(`${players.length} are active, on a team, and at the positions the league uses`);
    return players;
}

module.exports = { fetchNflPlayers, mapSleeperPlayers, mapSleeperPlayer, POSITION_MAP };