import { createContext, useContext } from "react";

// Rules every league shares, from GET /api/league: sports, season
// lengths, which sport seasons make up each year, playoff sizes.
// Loaded once in App.jsx and shared through React context.
// (This used to be league.js; league.js is now the league you're viewing.)
export const SettingsContext = createContext(null);

export function useSettings() {
    return useContext(SettingsContext);
}

// e.g. sportSeasonFor(settings, "NFL") -> "NFL-2026" for the current year
export function sportSeasonFor(settings, sport) {
    return settings.overallSeasons[settings.currentYear]?.[sport] ?? null;
}

// How many teams make the playoffs in a league of this size
export function playoffSpots(settings, leagueSize) {
    return settings.playoffStructure[leagueSize]?.playoffTeams ?? 0;
}
