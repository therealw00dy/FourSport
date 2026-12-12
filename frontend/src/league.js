import { createContext, useContext } from "react";

// The league you're currently viewing, set by LeagueLayout.jsx from the
// :leagueId in the URL. Holds:
//   league       { _id, name, ... }
//   teams        every team in the league
//   base         "/leagues/<id>", the start of every link and API path
//   reloadLeague call after adding or changing teams
export const LeagueContext = createContext(null);

export function useLeague() {
    return useContext(LeagueContext);
}

// Frontend pages and backend routes use the same shape, so one base
// works for both:
//   link:  `${base}/teams`  -> /leagues/<id>/teams      (a page)
//   API:   `${base}/teams`  -> /api/leagues/<id>/teams  (useApi adds /api)
export function leagueBase(leagueId) {
    return `/leagues/${leagueId}`;
}
