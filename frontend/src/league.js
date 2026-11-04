import { createContext, useContext } from "react";

// League settings from GET /api/league, loaded once in App.jsx and
// shared with every page through React context
export const LeagueContext = createContext(null);

export function useLeague() {
    return useContext(LeagueContext);
}

// e.g. sportSeasonFor(league, "NFL") -> "NFL-2026" for the current year
export function sportSeasonFor(league, sport) {
    return league.overallSeasons[league.currentYear]?.[sport] ?? null;
}

// How many teams make the playoffs in a league of this size
export function playoffSpots(league, leagueSize) {
    return league.playoffStructure[leagueSize]?.playoffTeams ?? 0;
}
