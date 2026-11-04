import { NavLink } from "react-router-dom";
import { SPORT_INFO } from "../sports";

// Tabs for switching sports, e.g. basePath "/standings" links to
// /standings/NFL, /standings/NBA, ...
export default function SportTabs({ basePath, sports }) {
    return (
        <nav className="sport-tabs" aria-label="Sport">
            {sports.map((sport) => (
                <NavLink
                    key={sport}
                    to={`${basePath}/${sport}`}
                    className="sport-tab"
                    style={{ "--sport": SPORT_INFO[sport].color }}
                >
                    {sport}
                </NavLink>
            ))}
        </nav>
    );
}
