import { useEffect, useState } from "react";

// GET a backend route, e.g. apiGet("/teams") -> /api/teams.
// Throws an Error carrying the backend's error message and HTTP status.
export async function apiGet(path) {
    const res = await fetch(`/api${path}`);
    const body = await res.json().catch(() => ({}));

    if (!res.ok) {
        const error = new Error(body.error || `Request failed (${res.status})`);
        error.status = res.status;
        throw error;
    }
    return body;
}

// Loads a route whenever `path` changes. Returns { data, error, loading }.
// Pass null to skip loading (e.g. when a needed value isn't known yet).
export function useApi(path) {
    const [state, setState] = useState({ data: null, error: null, loading: Boolean(path) });

    useEffect(() => {
        if (!path) {
            setState({ data: null, error: null, loading: false });
            return;
        }

        // If the path changes before this request finishes, ignore the
        // old response so it can't overwrite the newer one
        let cancelled = false;
        setState({ data: null, error: null, loading: true });

        apiGet(path)
            .then((data) => {
                if (!cancelled) setState({ data, error: null, loading: false });
            })
            .catch((error) => {
                if (!cancelled) setState({ data: null, error, loading: false });
            });

        return () => {
            cancelled = true;
        };
    }, [path]);

    return state;
}
