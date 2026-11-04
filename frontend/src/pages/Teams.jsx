import { Link } from "react-router-dom";
import { useApi } from "../api";
import Status from "../components/Status";

export default function Teams() {
    const { data: teams, error, loading } = useApi("/teams");

    let content;
    if (loading) {
        content = <Status>Loading teams…</Status>;
    } else if (error) {
        content = <Status tone="error">{error.message}</Status>;
    } else if (teams.length === 0) {
        content = <Status>No teams yet. Create them with POST /api/teams to get started.</Status>;
    } else {
        content = (
            <ul className="team-list">
                {teams.map((team) => (
                    <li key={team._id}>
                        <Link to={`/teams/${team._id}`} className="team-list__name">
                            {team.name}
                        </Link>
                        {team.owner && <span className="team-list__owner">{team.owner}</span>}
                    </li>
                ))}
            </ul>
        );
    }

    return (
        <section>
            <h1 className="page-title">Teams</h1>
            {content}
        </section>
    );
}
