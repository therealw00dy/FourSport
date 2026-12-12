import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest, useApi } from "../api";
import { useLeague } from "../league";
import { useSettings } from "../settings";
import Status from "../components/Status";

// How many players to show at once. The page asks for one extra so it
// can tell whether there are more than this.
const PAGE_SIZE = 50;

export default function Players() {
    const settings = useSettings();
    const { teams, base } = useLeague();

    // Filters live in the URL (?search=...&sport=NFL&freeAgents=true), so
    // the back button works and a filtered list can be shared as a link
    const [params, setParams] = useSearchParams();
    const search = params.get("search") ?? "";
    const sport = params.get("sport") ?? "";
    const freeAgentsOnly = params.get("freeAgents") === "true";

    // Change one filter and keep the others
    function setFilter(key, value) {
        setParams(
            (prev) => {
                const next = new URLSearchParams(prev);
                if (value) next.set(key, value);
                else next.delete(key);
                return next;
            },
            { replace: true }
        );
    }

    // What's typed in the box. The URL (and the request) only updates
    // once typing pauses, instead of on every key.
    const [typed, setTyped] = useState(search);
    useEffect(() => {
        const timer = setTimeout(() => {
            if (typed.trim() !== search) setFilter("search", typed.trim());
        }, 300);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [typed]);

    const query = new URLSearchParams({ active: "true", limit: String(PAGE_SIZE + 1) });
    if (search) query.set("search", search);
    if (sport) query.set("sport", sport);
    if (freeAgentsOnly) query.set("freeAgents", "true");
    const { data, error, loading, reload } = useApi(`${base}/players?${query}`);

    // Which team the Add buttons put players on
    const [addTo, setAddTo] = useState(teams[0]?._id ?? "");
    const [adding, setAdding] = useState(null);
    const [message, setMessage] = useState(null);

    const teamName = new Map(teams.map((t) => [t._id, t.name]));

    async function addPlayer(player) {
        setAdding(player._id);
        setMessage(null);
        try {
            const result = await apiRequest(`${base}/teams/${addTo}/roster`, {
                method: "POST",
                body: { playerId: player._id },
            });
            setMessage({ tone: "info", text: result.message });
            reload();
        } catch (err) {
            setMessage({ tone: "error", text: err.message });
        } finally {
            setAdding(null);
        }
    }

    const players = data?.slice(0, PAGE_SIZE) ?? [];
    const hasMore = (data?.length ?? 0) > PAGE_SIZE;

    let content;
    if (loading) {
        content = <Status>Loading players…</Status>;
    } else if (error) {
        content = <Status tone="error">{error.message}</Status>;
    } else if (players.length === 0) {
        content = <Status>No players match those filters.</Status>;
    } else {
        content = (
            <>
                <div className="table-scroll">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th scope="col">Position</th>
                                <th scope="col">Player</th>
                                <th scope="col">Sport</th>
                                <th scope="col">Team</th>
                                <th scope="col">Fantasy team</th>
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
                                    <td>{p.sport}</td>
                                    <td>{p.realTeam || "–"}</td>
                                    <td>
                                        {p.fantasyTeam ? (
                                            <Link to={`${base}/teams/${p.fantasyTeam}`}>
                                                {teamName.get(p.fantasyTeam) ?? "Unknown team"}
                                            </Link>
                                        ) : (
                                            <span className="free-agent">Free agent</span>
                                        )}
                                    </td>
                                    <td className="num">
                                        {!p.fantasyTeam && addTo && (
                                            <button
                                                type="button"
                                                className="button button--small"
                                                onClick={() => addPlayer(p)}
                                                disabled={adding !== null}
                                                aria-label={`Add ${p.name} to ${teamName.get(addTo)}`}
                                            >
                                                {adding === p._id ? "Adding…" : "Add"}
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {hasMore && (
                    <p className="footnote">
                        Showing the first {PAGE_SIZE}. Search by name or pick a sport to narrow it down.
                    </p>
                )}
            </>
        );
    }

    return (
        <section>
            <h1 className="page-title">Players</h1>
            <p className="page-intro">
                Every player in the game. Free agents can be added to any team in this league.
            </p>

            <div className="filters">
                <label className="field field--grow">
                    <span className="field__label">Search by name</span>
                    <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="e.g. Mahomes" />
                </label>

                <label className="field">
                    <span className="field__label">Sport</span>
                    <select value={sport} onChange={(e) => setFilter("sport", e.target.value)}>
                        <option value="">All sports</option>
                        {settings.sports.map((s) => (
                            <option key={s} value={s}>{s}</option>
                        ))}
                    </select>
                </label>

                <label className="field">
                    <span className="field__label">Add players to</span>
                    <select value={addTo} onChange={(e) => setAddTo(e.target.value)} disabled={teams.length === 0}>
                        {teams.length === 0 && <option value="">No teams yet</option>}
                        {teams.map((t) => (
                            <option key={t._id} value={t._id}>{t.name}</option>
                        ))}
                    </select>
                </label>

                <label className="checkbox">
                    <input
                        type="checkbox"
                        checked={freeAgentsOnly}
                        onChange={(e) => setFilter("freeAgents", e.target.checked ? "true" : "")}
                    />
                    Free agents only
                </label>
            </div>

            {message && (
                <p className={message.tone === "error" ? "form-error" : "form-success"} role="status">
                    {message.text}
                </p>
            )}

            {content}
        </section>
    );
}
