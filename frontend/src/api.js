import { useCallback, useEffect, useRef, useState } from "react";

// Sends a request to the backend, e.g. apiRequest("/leagues") -> GET /api/leagues.
// Pass { method, body } to send data. Throws an Error carrying the
// backend's error message and HTTP status.
export async function apiRequest(path, { method = "GET", body } = {}) {
    const res = await fetch(`/api${path}`, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
        const error = new Error(data.error || `Request failed (${res.status})`);
        error.status = res.status;
        throw error;
    }
    return data;
}

// Kept so older code that calls apiGet still works
export function apiGet(path) {
    return apiRequest(path);
}

// Loads a route whenever `path` changes. Returns { data, error, loading, reload }.
// Pass null to skip loading (e.g. when a needed value isn't known yet).
// Call reload() after changing something (like adding a team) to fetch again.
export function useApi(path) {
    const [state, setState] = useState({ data: null, error: null, loading: Boolean(path) });
    // Bumping this number re-runs the effect below without changing the path
    const [version, setVersion] = useState(0);
    const reload = useCallback(() => setVersion((v) => v + 1), []);
    // Which path the current data came from
    const loadedPath = useRef(null);

    useEffect(() => {
        if (!path) {
            loadedPath.current = null;
            setState({ data: null, error: null, loading: false });
            return;
        }

        // If the path changes before this request finishes, ignore the
        // old response so it can't overwrite the newer one
        let cancelled = false;
        // A new path starts empty. A reload of the same path keeps the old
        // data on screen until the new data arrives, so the page doesn't flash.
        // (Checking prev.data matters: in development React runs this effect
        // twice on purpose, and the second run isn't a real reload.)
        const samePath = loadedPath.current === path;
        loadedPath.current = path;
        setState((prev) =>
            samePath && prev.data !== null
                ? { data: prev.data, error: null, loading: false }
                : { data: null, error: null, loading: true }
        );

        apiRequest(path)
            .then((data) => {
                if (!cancelled) setState({ data, error: null, loading: false });
            })
            .catch((error) => {
                if (!cancelled) setState({ data: null, error, loading: false });
            });

        return () => {
            cancelled = true;
        };
    }, [path, version]);

    return { ...state, reload };
}
