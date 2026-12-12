import { Link } from "react-router-dom";
import { useApi } from "../api";
import { useLeague } from "../league";
import { useSettings } from "../settings";
import { SPORT_INFO } from "../sports";
import Status from "../components/Status";

// "NBA and NHL" / "NFL, NBA, and NHL"
function joinSports(list) {
    if (list.length <= 1) return list.join("");
    if (list.length === 2) return `${list[0]} and ${list[1]}`;
    return `${list.slice(0, -1).join(", ")}, and ${list[list.length - 1]}`;
}

export default function Overall() {
    const settings = useSettings();
    const { league, teams, base } = useLeague();
    const year = settings.currentYear;
    const yearSports = Object.keys(settings.overallSeasons[year] || {});
    const { data, error, loading } = useApi(`${base}/standings/overall/${year}`);

    if (teams.length === 0) {
        return (
            <section>
                <h1 className="page-title">{league.name}</h1>
                <Status>
                    This league has no teams yet. <Link to={`${base}/teams`}>Add some teams</Link> to get started.
                </Status>
            </section>
        );
    }

    if (loading) return <Status>Loading the {year} standings…</Status>;
    if (error) return <Status tone="error">{error.message}</Status>;

    const rows = data.standings;
    const pending = data.incompleteSports;
    const counted = yearSports.filter((s) => !pending.includes(s));

    if (rows.length === 0) {
        return (
            <section>
                <h1 className="page-title">{league.name}, {year} season</h1>
                <Status>
                    No sport has crowned a champion yet. Placement points show up here once
                    one sport finishes its playoffs. <Link to={`${base}/standings`}>Check the sport standings</Link>.
                </Status>
            </section>
        );
    }

    const leagueSize = rows.length;
    // Full bar = a perfect year: first place in every sport
    const maxPoints = leagueSize * yearSports.length;
    const tiedForFirst = rows.some((r) => r.tiedForFirst);

    return (
        <section>
            <h1 className="page-title">{league.name}, {year} season</h1>
            <p className="page-intro">
                Each sport awards points by final place, {leagueSize} for first down to 1 for last.
                The most points across every sport wins the year.
                {pending.length > 0 && ` ${joinSports(pending)} ${pending.length === 1 ? "is" : "are"} still being played, so ${pending.length === 1 ? "it isn’t" : "they aren’t"} counted yet.`}
            </p>

            <ul className="sport-legend">
                {yearSports.map((s) => (
                    <li key={s} className={pending.includes(s) ? "is-pending" : undefined}>
                        <span className="swatch" style={{ background: SPORT_INFO[s].color }} />
                        {s}
                    </li>
                ))}
            </ul>

            <ol className="overall-list">
                {rows.map((row, i) => (
                    <li key={row.teamId} className={i === 0 ? "overall-row is-leader" : "overall-row"}>
                        <span className="overall-rank">{i + 1}</span>
                        <Link to={`${base}/teams/${row.teamId}`} className="overall-team">
                            {row.teamName}
                        </Link>
                        <span className="overall-total">
                            {row.total}
                            <span className="overall-total__unit"> pts</span>
                        </span>

                        <div
                            className="overall-bar"
                            role="img"
                            aria-label={counted.map((s) => `${s} ${row.bySport[s] ?? 0}`).join(", ")}
                        >
                            <div className="overall-bar__fill">
                                {counted.map((s) =>
                                    row.bySport[s] ? (
                                        <span
                                            key={s}
                                            className="overall-bar__segment"
                                            style={{
                                                width: `${(row.bySport[s] / maxPoints) * 100}%`,
                                                background: SPORT_INFO[s].color,
                                            }}
                                        />
                                    ) : null
                                )}
                            </div>
                        </div>

                        <span className="overall-breakdown" aria-hidden="true">
                            {counted.map((s) => (
                                <span key={s}>
                                    {s} {row.bySport[s] ?? 0}
                                </span>
                            ))}
                        </span>
                    </li>
                ))}
            </ol>

            {tiedForFirst && <p className="footnote">Teams tied for first split the pot.</p>}
        </section>
    );
}
