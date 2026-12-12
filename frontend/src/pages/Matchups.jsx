import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useApi } from "../api";
import { useLeague } from "../league";
import { sportSeasonFor, useSettings } from "../settings";
import { formatPoints } from "../format";
import SportTabs from "../components/SportTabs";
import Status from "../components/Status";

export default function Matchups() {
    const { sport } = useParams();
    const settings = useSettings();
    const { base } = useLeague();

    return (
        <section>
            <h1 className="page-title">Matchups</h1>
            <SportTabs basePath={`${base}/matchups`} sports={settings.sports} />
            {/* key gives each sport (and league) a fresh component, so the
                selected week resets when you switch */}
            <SportMatchups key={`${base}-${sport}`} sport={sport} settings={settings} base={base} />
        </section>
    );
}

function SportMatchups({ sport, settings, base }) {
    const validSport = settings.sports.includes(sport);
    const sportSeason = validSport ? sportSeasonFor(settings, sport) : null;

    const { data, error, loading } = useApi(
        sportSeason ? `${base}/matchups?sport=${sport}&sportSeason=${encodeURIComponent(sportSeason)}` : null
    );
    const [chosenWeek, setChosenWeek] = useState(null);

    if (!validSport) return <Status tone="error">There’s no {sport} league. Pick a sport above.</Status>;
    if (!sportSeason) return <Status>{sport} isn’t part of the {settings.currentYear} season.</Status>;
    if (loading) return <Status>Loading {sportSeason} matchups…</Status>;
    if (error) return <Status tone="error">{error.message}</Status>;
    if (data.length === 0) return <Status>No {sportSeason} schedule has been made yet.</Status>;

    // Group matchups by week
    const byWeek = new Map();
    for (const m of data) {
        if (!byWeek.has(m.week)) byWeek.set(m.week, []);
        byWeek.get(m.week).push(m);
    }
    const weeks = [...byWeek.keys()].sort((a, b) => a - b);

    // Default to the latest week with scores, or week 1 if nothing is scored
    const scoredWeeks = weeks.filter((w) => byWeek.get(w).some((m) => m.isFinal));
    const defaultWeek = scoredWeeks.length ? scoredWeeks[scoredWeeks.length - 1] : weeks[0];
    const week = chosenWeek ?? defaultWeek;

    const weekIndex = weeks.indexOf(week);
    const weekMatchups = byWeek.get(week);
    const playoffRound = weekMatchups.find((m) => m.isPlayoff)?.playoffRound;

    return (
        <>
            <div className="week-stepper">
                <button
                    type="button"
                    onClick={() => setChosenWeek(weeks[weekIndex - 1])}
                    disabled={weekIndex === 0}
                    aria-label="Previous week"
                >
                    Previous
                </button>
                <h2 className="week-stepper__label">
                    Week {week}
                    {playoffRound && <span className="week-stepper__note">Playoffs, round {playoffRound}</span>}
                </h2>
                <button
                    type="button"
                    onClick={() => setChosenWeek(weeks[weekIndex + 1])}
                    disabled={weekIndex === weeks.length - 1}
                    aria-label="Next week"
                >
                    Next
                </button>
            </div>

            <ul className="matchup-list">
                {weekMatchups.map((m) => (
                    <MatchupCard key={m._id} matchup={m} base={base} />
                ))}
            </ul>
        </>
    );
}

function MatchupCard({ matchup, base }) {
    const { homeTeam, awayTeam, homeScore, awayScore, isFinal } = matchup;
    const homeWon = isFinal && homeScore > awayScore;
    const awayWon = isFinal && awayScore > homeScore;

    return (
        <li className="matchup">
            <TeamLine team={homeTeam} score={homeScore} won={homeWon} isFinal={isFinal} base={base} />
            <TeamLine team={awayTeam} score={awayScore} won={awayWon} isFinal={isFinal} base={base} />
            {!isFinal && <p className="matchup__pending">Not scored yet</p>}
        </li>
    );
}

function TeamLine({ team, score, won, isFinal, base }) {
    return (
        <div className={won ? "matchup__team is-winner" : "matchup__team"}>
            {team ? <Link to={`${base}/teams/${team._id}`}>{team.name}</Link> : <span>Deleted team</span>}
            <span className="matchup__score">{isFinal ? formatPoints(score) : "–"}</span>
        </div>
    );
}
