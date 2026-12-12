import { Link, Navigate, Route, Routes, useParams } from "react-router-dom";
import { useApi } from "./api";
import { LeagueContext, leagueBase } from "./league";
import { useSettings } from "./settings";
import Status from "./components/Status";
import Overall from "./pages/Overall";
import Standings from "./pages/Standings";
import Matchups from "./pages/Matchups";
import Teams from "./pages/Teams";
import TeamDetail from "./pages/TeamDetail";
import Players from "./pages/Players";

// Everything under /leagues/:leagueId. Loads that league once and shares
// it with every page below through LeagueContext.
export default function LeagueLayout() {
    const { leagueId } = useParams();
    const settings = useSettings();
    const base = leagueBase(leagueId);
    const { data, error, loading, reload } = useApi(`${base}`);

    if (loading) return <Status>Loading the league…</Status>;
    // 400 means the id isn't even a valid id (someone typed the URL)
    if (error?.status === 404 || error?.status === 400) {
        return (
            <Status tone="error">
                That league doesn’t exist. <Link to="/">Pick one of your leagues</Link>.
            </Status>
        );
    }
    if (error) return <Status tone="error">{error.message}</Status>;

    const value = { league: data.league, teams: data.teams, base, reloadLeague: reload };
    const firstSport = settings.sports[0];

    // These paths are relative to /leagues/:leagueId, so "teams" here
    // means /leagues/:leagueId/teams
    return (
        <LeagueContext.Provider value={value}>
            <Routes>
                <Route index element={<Overall />} />
                <Route path="standings" element={<Navigate to={`${base}/standings/${firstSport}`} replace />} />
                <Route path="standings/:sport" element={<Standings />} />
                <Route path="matchups" element={<Navigate to={`${base}/matchups/${firstSport}`} replace />} />
                <Route path="matchups/:sport" element={<Matchups />} />
                <Route path="teams" element={<Teams />} />
                <Route path="teams/:id" element={<TeamDetail />} />
                <Route path="players" element={<Players />} />
                <Route
                    path="*"
                    element={
                        <Status>
                            There’s no page here. <Link to={base}>Go to the overall standings</Link>.
                        </Status>
                    }
                />
            </Routes>
        </LeagueContext.Provider>
    );
}
