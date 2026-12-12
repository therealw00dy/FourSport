import { useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";
import { useLeague } from "../league";
import { useSettings } from "../settings";
import Status from "../components/Status";

export default function Teams() {
    const settings = useSettings();
    // Teams come from the league context (loaded once in LeagueLayout),
    // so there's no separate request on this page
    const { league, teams, base, reloadLeague } = useLeague();
    const sizes = Object.keys(settings.playoffStructure).map(Number);

    return (
        <section>
            <h1 className="page-title">Teams</h1>
            <p className="page-intro">
                {league.name} has {teams.length} {teams.length === 1 ? "team" : "teams"}.
                Leagues can have {sizes.join(", ")} teams for playoffs to work.
            </p>

            {teams.length === 0 ? (
                <Status>No teams yet. Add the first one below.</Status>
            ) : (
                <ul className="team-list">
                    {teams.map((team) => (
                        <li key={team._id}>
                            <Link to={`${base}/teams/${team._id}`} className="team-list__name">
                                {team.name}
                            </Link>
                            {team.owner && <span className="team-list__owner">{team.owner}</span>}
                        </li>
                    ))}
                </ul>
            )}

            <AddTeamForm base={base} reloadLeague={reloadLeague} />
        </section>
    );
}

function AddTeamForm({ base, reloadLeague }) {
    const [name, setName] = useState("");
    const [owner, setOwner] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);

    async function handleSubmit(event) {
        event.preventDefault();
        setSaving(true);
        setError(null);

        try {
            await apiRequest(`${base}/teams`, {
                method: "POST",
                body: { name: name.trim(), owner: owner.trim() || undefined },
            });
            setName("");
            setOwner("");
            // Reload the league so the new team shows up here and on every page
            reloadLeague();
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <form className="inline-form" onSubmit={handleSubmit}>
            <h2 className="section-title">Add a team</h2>
            <div className="inline-form__row">
                <label className="field">
                    <span className="field__label">Team name</span>
                    <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} />
                </label>
                <label className="field">
                    <span className="field__label">Owner (optional)</span>
                    <input value={owner} onChange={(e) => setOwner(e.target.value)} maxLength={60} />
                </label>
                <button type="submit" className="button" disabled={saving || !name.trim()}>
                    {saving ? "Adding…" : "Add team"}
                </button>
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
        </form>
    );
}
