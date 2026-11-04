import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
    plugins: [react()],
    server: {
        // Any request starting with /api gets forwarded to the backend,
        // so the frontend can just call fetch("/api/teams")
        proxy: {
            "/api": "http://localhost:3000",
        },
    },
});
