import { Link, NavLink, useMatch, useNavigate } from "react-router-dom";
import { leagueBase } from "../league";

// Which page to land on when switching leagues, so you stay on the same
// kind of page. "standings/NFL" stays "standings/NFL", but a team page
// goes to the team list, since that team isn't in the other league.
function samePageIn(rest) {
    const section = rest.split("/")[0];
    if (section === "teams") return "teams";
    return rest;
}

export default function SiteHeader({ leagues }) {
    const navigate = useNavigate();
    // The header sits outside the page routes, so it reads the league id
    // by matching the URL itself. null when you're not inside a league.
    const match = useMatch("/leagues/:leagueId/*");
    const leagueId = match?.params.leagueId;
    const rest = match?.params["*"] ?? "";
    const current = leagues.find((l) => l._id === leagueId);
    const base = leagueId ? leagueBase(leagueId) : null;

    function switchLeague(event) {
        const id = event.target.value;
        const page = samePageIn(rest);
        navigate(page ? `${leagueBase(id)}/${page}` : leagueBase(id));
    }

    return (
        <header className="site-header">
            <div className="site-header__inner">
                <div className="site-header__league">
                    <Link to="/" className="brand">FourSport</Link>

                    {current && leagues.length > 1 && (
                        <label className="league-switcher">
                            <span className="visually-hidden">League</span>
                            <select value={leagueId} onChange={switchLeague}>
                                {leagues.map((l) => (
                                    <option key={l._id} value={l._id}>
                                        {l.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                    )}
                    {current && leagues.length === 1 && <span className="league-name">{current.name}</span>}
                </div>

                {base && (
                    <nav className="site-nav" aria-label="League">
                        {/* end: only highlight Overall on the league's own page */}
                        <NavLink to={base} end>Overall</NavLink>
                        <NavLink to={`${base}/standings`}>Standings</NavLink>
                        <NavLink to={`${base}/matchups`}>Matchups</NavLink>
                        <NavLink to={`${base}/teams`}>Teams</NavLink>
                        <NavLink to={`${base}/players`}>Players</NavLink>
                    </nav>
                )}
            </div>
        </header>
    );
}
