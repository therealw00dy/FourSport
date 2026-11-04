import { useParams } from "react-router-dom";
import { useApi } from "../api";
import { useLeague } from "../league";
import { SPORT_INFO } from "../sports";
import Status from "../components/Status";

export default function TeamDetail() {
    const { id } = useParams();
    const league = useLeague();
    const { data, error, loading } = useApi(`/teams/${id}`);

    if (loading) return <Status>Loading team…</Status>;
    if (error?.status === 404 || error?.status === 400) {
        return <Status tone="error">That team doesn’t exist. It may have been deleted.</Status>;
    }
    if (error) return <Status tone="error">{error.message}</Status>;

    const { team, roster } = data;

    return (
        <section>
            <h1 className="page-title">{team.name}</h1>
            <p className="page-intro">
                {team.owner ? `Managed by ${team.owner}. ` : ""}
                {roster.length} players across {league.sports.length} sports.
            </p>

            {league.sports.map((sport) => {
                const players = roster.filter((p) => p.sport === sport);
                const showRealTeam = players.some((p) => p.realTeam);

                return (
                    <div key={sport} className="roster-group" style={{ "--sport": SPORT_INFO[sport].color }}>
                        <h2 className="roster-group__title">
                            {sport}
                            <span className="roster-group__count">{players.length} players</span>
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
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {players.map((p) => (
                                            <tr key={p._id}>
                                                <td className="position">{p.position}</td>
                                                <td>{p.name}</td>
                                                {showRealTeam && <td>{p.realTeam}</td>}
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
