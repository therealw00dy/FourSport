// One component for loading, empty, and error messages, so they all
// look and behave the same across pages
export default function Status({ tone = "info", children }) {
    return (
        <p className={`status status--${tone}`} role={tone === "error" ? "alert" : "status"}>
            {children}
        </p>
    );
}
