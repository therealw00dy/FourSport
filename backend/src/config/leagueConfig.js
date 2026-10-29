// League level setting, year sports grouping when decision is made
/*
/////////////////////////////////////////////////
DUE FOR CHANGING
////////////////////////////////////////////////
*/

const SPORTS_LIST = ["NFL", "NBA", "MLB", "NHL"];

// Each sport counts its own weeks starting at 1. Lengths from proposal document
const SPORT_SEASON_LENGTHS = {
    NFL: { regularSeasonWeeks: 14, playoffWeeks: 3 },
    NBA: { regularSeasonWeeks: 19, playoffWeeks: 3 },
    MLB: { regularSeasonWeeks: 22, playoffWeeks: 3 },
    NHL: { regularSeasonWeeks: 20, playoffWeeks: 3 },
};

// Which sport seasons counts towards year placement point.
// Labels can be renamed or regrouped
// MLB STILL UNDECIDED
const OVERALL_SEASONS = {
    2026: {
        NFL: "NFL-2026",
        NBA: "NBA-2026-27",
        MLB: "MLB-2026",
        NHL: "NHL-2026-27",
    },
};

module.exports = { SPORTS_LIST, SPORT_SEASON_LENGTHS, OVERALL_SEASONS };