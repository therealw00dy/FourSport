import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../api";
import { leagueBase } from "../league";
import Status from "../components/Status";

// The home page: every league, plus a form to start a new one
export default function Home({ leagues, reloadLeagues }) {
    return (
        <section>
            <h1 className="page-title">Your leagues</h1>
            <p className="page-intro">
                Each league runs its own NFL, NBA, MLB, and NHL seasons with its own teams.
                Players are shared, so the same player can be on a team in every league.
            </p>

            {leagues.length === 0 ? (
                <Status>No leagues yet. Create your first one below.</Status>
            ) : (
                <ul className="team-list">
                    {leagues.map((l) => (
                        <li key={l._id}>
                            <Link to={leagueBase(l._id)} className="team-list__name">
                                {l.name}
                            </Link>
                            <span className="team-list__owner">
                                Started {new Date(l.createdAt).toLocaleDateString()}
                            </span>
                        </li>
                    ))}
                </ul>
            )}

            <CreateLeagueForm reloadLeagues={reloadLeagues} />
        </section>
    );
}

function CreateLeagueForm({ reloadLeagues }) {
    const navigate = useNavigate();
    const [name, setName] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);

    async function handleSubmit(event) {
        // Stop the browser from reloading the page, which is what a
        // plain HTML form does on submit
        event.preventDefault();
        setSaving(true);
        setError(null);

        try {
            const league = await apiRequest("/leagues", { method: "POST", body: { name: name.trim() } });
            reloadLeagues();
            // A new league has no teams yet, so start there
            navigate(`${leagueBase(league._id)}/teams`);
        } catch (err) {
            setError(err.message);
            setSaving(false);
        }
    }

    return (
        <form className="inline-form" onSubmit={handleSubmit}>
            <h2 className="section-title">New league</h2>
            <div className="inline-form__row">
                <label className="field">
                    <span className="field__label">League name</span>
                    <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} />
                </label>
                <button type="submit" className="button" disabled={saving || !name.trim()}>
                    {saving ? "Creating…" : "Create league"}
                </button>
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
        </form>
    );
}
