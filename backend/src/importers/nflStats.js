// NFL weekly stats importer using Sleeper endpoint
// Turn Sleeper stat names into field names in FourSport NFL scoring forumla

const STATS_URL = "https://api.sleeper.app/v1/stats/nfl/regular";

const n = (value) => (typeof value === "number" ? value : 0);

// Points allowed
// Matches Sleeper's buckets
function pointsAllowedTier(pointsAllowed) {
    if (pointsAllowed === 0) return "dstAllow_0";
    if (pointsAllowed <= 6) return "dstAllow_1_6";
    if (pointsAllowed <= 13) return "dstAllow_7_13";
    if (pointsAllowed <= 20) return "dstAllow_14_20";
    if (pointsAllowed <= 27) return "dstAllow_21_27";
    if (pointsAllowed <= 34) return "dstAllow_28_34";
    return "dstAllow_35p";
}

// Offense and kicking
function mapPlayerStats(s) {
    return {
        passYards: n(s.pass_yd),
        passTD: n(s.pass_td),
        interceptions: n(s.pass_int),

        rushYards: n(s.rush_yd),
        rushTD: n(s.rush_td),

        receptions: n(s.rec),
        recYards: n(s.rec_yd),
        recTD: n(s.rec_td),

        fumblesLost: n(s.fum_lost),
        twoPtConversions: n(s.pass_2pt) + n(s.rush_2pt) + n(s.rec_2pt),

        // Field goal tiers: 0-39, 40-49, 50-59, 60+
        fgShort: n(s.fgm_0_19) + n(s.fgm_20_29) + n(s.fgm_30_39),
        fgMed: n(s.fgm_40_49),
        fgLong: n(s.fgm_50_59),
        fgDeep: n(s.fgm_60p),
        fgMissed: n(s.fgmiss),

        xpMade: n(s.xpm),
        xpMissed: Math.max(0, n(s.xpa) - n(s.xpm)),
    };
}

// Team defense and special teams
function mapDefenseStats(s) {
    const stats = {
        dstSack: n(s.sack),
        dstInt: n(s.int),
        dstFumbleRec: n(s.fum_rec),
        // Def TDs + ST TDs added so does not double count
        dstTD: n(s.def_td) + n(s.def_st_td),
        dstSafety: (s.safe),
        dstBlock: n(s.blk_kick),
        dst4thStop: n(s.def_4_and_stop),
    };

    // Only teams that played get points allowed
    // Shutout has no pts_allow field, so gp (games played) tells shutout apart from bye week
    if (n(s.gp) > 0) {
        stats[pointsAllowedTier(n(s.pts_allow))] = 1;
    }

    return stats;
}

function mapSleeperStatLine(sleeperStats, { isDefense }) {
    return isDefense ? mapDefenseStats(sleeperStats) : mapPlayerStats(sleeperStats);
}

// Every player's stats for one week of regular season
// Return object keyed by Sleeper player id, same as saved on import as externalId
async function fetchNflWeekStats(season, week) {
    const url = `${STATS_URL}/${season}/${week}`;
    const res = await fetch(url, {
        headers: { "User-Agent": "FourSport fantasy league (personal project)" },
    });
    if (!res.ok) {
        throw new Error(`Sleeper return ${res.status} for ${url}`);
    }
    return res.json();
}

module.exports = { fetchNflWeekStats, mapSleeperStatLine, pointsAllowedTier };