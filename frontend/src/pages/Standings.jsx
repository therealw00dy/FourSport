import { Link, useParams } from "react-router-dom";
import { useApi } from "../api";
import { useLeague } from "../league";
import { playoffSpots, sportSeasonFor, useSettings } from "../settings";
import { SPORT_INFO } from "../sports";
import { formatPoints } from "../format";
import SportTabs from "../components/SportTabs";
import Status from "../components/Status";

export default function Standings() {
    const { sport } = useParams();
    const settings = useSettings();
    const { base } = useLeague();

    const validSport = settings.sports.includes(sport);
    const sportSeason = validSport ? sportSeasonFor(settings, sport) : null;

    // Hooks have to run on every render, so the request is skipped with
    // null instead of returning early above this line
    const { data, error, loading } = useApi(
        sportSeason ? `${base}/standings/${sport}/${encodeURIComponent(sportSeason)}` : null
    );

    let content;
    if (!validSport) {
        content = <Status tone="error">There’s no {sport} league. Pick a sport above.</Status>;
    } else if (!sportSeason) {
        content = <Status>{sport} isn’t part of the {settings.currentYear} season.</Status>;
    } else if (loading) {
        content = <Status>Loading {sportSeason} standings…</Status>;
    } else if (error?.status === 404) {
        content = <Status>No {sportSeason} games have been scored yet.</Status>;
    } else if (error) {
        content = <Status tone="error">{error.message}</Status>;
    } else {
        content = <StandingsBody sport={sport} sportSeason={sportSeason} data={data} settings={settings} base={base} />;
    }

    return (
        <section>
            <h1 className="page-title">Standings</h1>
            <SportTabs basePath={`${base}/standings`} sports={settings.sports} />
            {content}
        </section>
    );
}

function StandingsBody({ sport, sportSeason, data, settings, base }) {
    const rows = data.standings;
    const spots = playoffSpots(settings, rows.length);
    const { playoffs, finalPlacement } = data;
    const champion = finalPlacement?.[0];
    const currentRound = playoffs.pendingRound ?? (playoffs.roundsCompleted > 0 ? playoffs.roundsCompleted + 1 : null);

    return (
        <>
            {playoffs.complete && champion && (
                <div className="champion-banner" style={{ "--sport": SPORT_INFO[sport].color }}>
                    <span className="champion-banner__label">{sportSeason} champion</span>
                    <Link to={`${base}/teams/${champion.teamId}`} className="champion-banner__team">
                        {champion.teamName}
                    </Link>
                </div>
            )}

            <p className="page-intro">
                {sportSeason} regular season. The top {spots} make the playoffs.
                {!playoffs.complete && currentRound && ` Playoff round ${currentRound} is underway.`}
            </p>

            <div className="table-scroll">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th scope="col" className="num">Seed</th>
                            <th scope="col">Team</th>
                            <th scope="col" className="num">Record</th>
                            <th scope="col" className="num">Points for</th>
                            <th scope="col" className="num">Points against</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => (
                            <tr key={row.teamId} className={row.seed === spots ? "playoff-cutoff" : undefined}>
                                <td className="num">{row.seed}</td>
                                <td>
                                    <Link to={`${base}/teams/${row.teamId}`}>{row.teamName}</Link>
                                </td>
                                <td className="num">
                                    {row.wins}-{row.losses}
                                    {row.ties > 0 && `-${row.ties}`}
                                </td>
                                <td className="num">{formatPoints(row.pointsFor)}</td>
                                <td className="num">{formatPoints(row.pointsAgainst)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <p className="footnote">The line marks the playoff cutoff. Ties in record go to more points scored.</p>

            {playoffs.complete && finalPlacement && (
                <>
                    <h2 className="section-title">Final order</h2>
                    <p className="page-intro">Points each team earns toward the overall year.</p>
                    <ol className="placement-list">
                        {finalPlacement.map((p) => {
                            // Points toward the overall year: N for 1st down to 1 for last
                            const points = rows.length - p.place + 1;
                            return (
                                <li key={p.teamId}>
                                    <span className="placement-list__place">{p.place}</span>
                                    <Link to={`${base}/teams/${p.teamId}`}>{p.teamName}</Link>
                                    <span className="placement-list__points">
                                        {points} {points === 1 ? "pt" : "pts"}
                                    </span>
                                </li>
                            );
                        })}
                    </ol>
                </>
            )}
        </>
    );
}
