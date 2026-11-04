import { Link, NavLink, Navigate, Route, Routes } from "react-router-dom";
import { useApi } from "./api";
import { LeagueContext } from "./league";
import Status from "./components/Status";
import Overall from "./pages/Overall";
import Standings from "./pages/Standings";
import Matchups from "./pages/Matchups";
import Teams from "./pages/Teams";
import TeamDetail from "./pages/TeamDetail";

export default function App() {
    const { data: league, error, loading } = useApi("/league");

    return (
        <div className="app">
            <header className="site-header">
                <div className="site-header__inner">
                    <Link to="/" className="brand">QuesoMen</Link>
                    <nav className="site-nav" aria-label="Main">
                        <NavLink to="/" end>Overall</NavLink>
                        <NavLink to="/standings">Standings</NavLink>
                        <NavLink to="/matchups">Matchups</NavLink>
                        <NavLink to="/teams">Teams</NavLink>
                    </nav>
                </div>
            </header>

            <main className="page">
                {loading && <Status>Loading the league…</Status>}

                {error && (
                    <Status tone="error">
                        Couldn’t reach the backend ({error.message}). Make sure it’s running with
                        node src/index.js in the backend folder.
                    </Status>
                )}

                {league && (
                    <LeagueContext.Provider value={league}>
                        <Routes>
                            <Route path="/" element={<Overall />} />
                            <Route path="/standings" element={<Navigate to={`/standings/${league.sports[0]}`} replace />} />
                            <Route path="/standings/:sport" element={<Standings />} />
                            <Route path="/matchups" element={<Navigate to={`/matchups/${league.sports[0]}`} replace />} />
                            <Route path="/matchups/:sport" element={<Matchups />} />
                            <Route path="/teams" element={<Teams />} />
                            <Route path="/teams/:id" element={<TeamDetail />} />
                            <Route
                                path="*"
                                element={
                                    <Status>
                                        There’s no page here. <Link to="/">Go to the overall standings</Link>.
                                    </Status>
                                }
                            />
                        </Routes>
                    </LeagueContext.Provider>
                )}
            </main>
        </div>
    );
}
