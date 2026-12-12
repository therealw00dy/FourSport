import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest, useApi } from "../api";
import { useLeague } from "../league";
import { useSettings } from "../settings";
import { SPORT_INFO } from "../sports";
import Status from "../components/Status";

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function TeamDetail() {
    const { id } = useParams();
    const settings = useSettings();
    const { base } = useLeague();
    const { data, error, loading, reload } = useApi(`${base}/teams/${id}`);
    const [dropping, setDropping] = useState(null);
    const [dropError, setDropError] = useState(null);

    if (loading) return <Status>Loading team…</Status>;
    if (error?.status === 404 || error?.status === 400) {
        return (
            <Status tone="error">
                That team isn’t in this league. It may have been deleted. <Link to={`${base}/teams`}>See all teams</Link>.
            </Status>
        );
    }
    if (error) return <Status tone="error">{error.message}</Status>;

    const { team, roster } = data;

    async function drop(player) {
        setDropping(player._id);
        setDropError(null);
        try {
            await apiRequest(`${base}/teams/${team._id}/roster/${player._id}`, { method: "DELETE" });
            reload();
        } catch (err) {
            setDropError(`Couldn’t drop ${player.name}: ${err.message}`);
        } finally {
            setDropping(null);
        }
    }

    return (
        <section>
            <h1 className="page-title">{team.name}</h1>
            <p className="page-intro">
                {team.owner ? `Managed by ${team.owner}. ` : ""}
                {plural(roster.length, "player")} across {settings.sports.length} sports.{" "}
                <Link to={`${base}/players?freeAgents=true`}>Find free agents</Link>.
            </p>
            {dropError && <p className="form-error" role="alert">{dropError}</p>}

            {settings.sports.map((sport) => {
                const players = roster.filter((p) => p.sport === sport);
                const showRealTeam = players.some((p) => p.realTeam);

                return (
                    <div key={sport} className="roster-group" style={{ "--sport": SPORT_INFO[sport].color }}>
                        <h2 className="roster-group__title">
                            {sport}
                            <span className="roster-group__count">{plural(players.length, "player")}</span>
                        </h2>

                        {players.length === 0 ? (
                            <p className="footnote">No {sport} players on this roster.</p>
                        ) : (
                            <div className="table-scroll">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th scope="col">Position</th>
                                            <th scope="col">Player</th>
                                            {showRealTeam && <th scope="col">Team</th>}
                                            <th scope="col" className="num">
                                                <span className="visually-hidden">Actions</span>
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {players.map((p) => (
                                            <tr key={p._id}>
                                                <td className="position">{p.position}</td>
                                                <td>{p.name}</td>
                                                {showRealTeam && <td>{p.realTeam}</td>}
                                                <td className="num">
                                                    <button
                                                        type="button"
                                                        className="button button--small button--quiet"
                                                        onClick={() => drop(p)}
                                                        disabled={dropping !== null}
                                                        aria-label={`Drop ${p.name}`}
                                                    >
                                                        {dropping === p._id ? "Dropping…" : "Drop"}
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                );
            })}
        </section>
    );
}
