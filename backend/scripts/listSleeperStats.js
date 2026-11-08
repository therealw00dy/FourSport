// Lists every stat name Sleeper uses across several weeks, so we can
// see exactly which fields exist without searching by hand.
//
// Run from backend/:  node scripts/listSleeperStats.js

const SEASON = 2025;
const WEEKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

// The fields we still need to confirm, plus patterns to look for
const WANTED = ["rec", "rec_yd", "rec_td", "fum_lost", "def_td", "safe", "blk_kick"];
const PATTERNS = ["2pt", "td", "safe", "blk", "fum"];

async function main() {
    // stat name -> how many player-weeks it appeared in
    const counts = new Map();

    for (const week of WEEKS) {
        const url = `https://api.sleeper.app/v1/stats/nfl/regular/${SEASON}/${week}`;
        const res = await fetch(url);
        if (!res.ok) {
            console.log(`Week ${week}: request failed (${res.status})`);
            continue;
        }

        const statsByPlayer = await res.json();
        for (const stats of Object.values(statsByPlayer)) {
            for (const key of Object.keys(stats)) {
                counts.set(key, (counts.get(key) || 0) + 1);
            }
        }
        console.log(`Week ${week}: ${Object.keys(statsByPlayer).length} players`);
    }

    console.log("\n--- Fields we need ---");
    for (const name of WANTED) {
        console.log(`${counts.has(name) ? "FOUND  " : "MISSING"}  ${name}`);
    }

    for (const pattern of PATTERNS) {
        const matches = [...counts.keys()].filter((k) => k.includes(pattern)).sort();
        console.log(`\n--- Names containing "${pattern}" ---`);
        console.log(matches.join(", ") || "(none)");
    }

    console.log(`\n${counts.size} different stat names in total.`);
}

main().catch((err) => console.error("Failed:", err.message));