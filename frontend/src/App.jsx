import { Link, Route, Routes } from "react-router-dom";
import { useApi } from "./api";
import { SettingsContext } from "./settings";
import Status from "./components/Status";
import SiteHeader from "./components/SiteHeader";
import LeagueLayout from "./LeagueLayout";
import Home from "./pages/Home";

export default function App() {
    // Shared rules (sports, seasons, playoff sizes), the same for every league
    const settings = useApi("/league");
    // Every league, for the home page and the header's league switcher
    const leagues = useApi("/leagues");

    const error = settings.error || leagues.error;

    return (
        <div className="app">
            <SiteHeader leagues={leagues.data ?? []} />

            <main className="page">
                {(settings.loading || leagues.loading) && <Status>Loading…</Status>}

                {error && (
                    <Status tone="error">
                        Couldn’t reach the backend ({error.message}). Make sure it’s running with
                        node src/index.js in the backend folder.
                    </Status>
                )}

                {settings.data && leagues.data && (
                    <SettingsContext.Provider value={settings.data}>
                        <Routes>
                            <Route path="/" element={<Home leagues={leagues.data} reloadLeagues={leagues.reload} />} />
                            {/* The /* lets LeagueLayout handle everything after the league id */}
                            <Route path="/leagues/:leagueId/*" element={<LeagueLayout />} />
                            <Route
                                path="*"
                                element={
                                    <Status>
                                        There’s no page here. <Link to="/">Go to your leagues</Link>.
                                    </Status>
                                }
                            />
                        </Routes>
                    </SettingsContext.Provider>
                )}
            </main>
        </div>
    );
}
