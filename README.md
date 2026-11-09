# FourSport

A full-stack fantasy sports app for a four-sport dynasty league covering the **NFL, NBA, MLB, and NHL**. Each sport runs as its own head-to-head league with its own schedule, standings, playoffs, and champion, and an overall winner is crowned by adding up each team's finishes across all four sports.

Built for a friend league, using real NFL players and real weekly stats scored under the league's own rules.

> **Status:** In active development. NFL runs end to end on real data; NBA, MLB, and NHL currently use generated test data. See the [roadmap](#roadmap).

---

## Features

- **Four leagues in one.** Each sport has its own matchups, standings, playoffs, and champion, on its own season calendar.
- **Overall champion by placement points.** In an N-team league, finishing 1st in a sport earns N points, 2nd earns N−1, down to 1 for last. The highest total across all four sports wins the year.
- **Best-ball lineups.** No weekly lineup setting: each team's highest-scoring eligible players fill its starting slots automatically, including FLEX, SUPERFLEX, and utility slots.
- **League-specific scoring.** Every sport has its own configurable formula, including custom NFL rules like graduated field goal points, points-allowed tiers for defenses, and a bonus for defensive 4th-down stops.
- **Real NFL data.** Players and weekly stats are imported from the Sleeper API and scored with the league's own formula. Results were spot-checked against Sleeper's PPR scoring for the same players and weeks.
- **Playoffs.** Bracket sizes and byes for 6, 8, 10, and 12-team leagues, reseeded each round, with ties going to the higher seed.
- **Season replay.** Rebuild and play out an entire season, from week 1 to a champion, from the stats already in the database.

## How It Works

1. **Import players.** A sport's player list is pulled from its data source and saved. Re-imports update names, teams, and positions, but never change fantasy rosters, and players who leave the league are marked inactive instead of deleted.
2. **Import weekly stats.** Each week's real stat lines are mapped to the league's scoring fields and saved with fantasy points already calculated.
3. **Score matchups.** For each matchup, the lineup optimizer picks each team's best possible lineup for that week, and the starters' points are totaled.
4. **Standings and playoffs.** Standings rank by record, with total points scored as the tiebreaker. The top teams advance to a bracket that's played out one round per week.
5. **Overall standings.** Once a sport crowns a champion, its final order converts to placement points toward the year.

## Tech Stack

| Layer    | Technology                        |
|----------|-----------------------------------|
| Frontend | React, Vite, React Router         |
| Backend  | Node.js, Express 5                |
| Database | MongoDB, Mongoose                 |
| Testing  | Jest                              |
| Data     | Sleeper API (NFL players and stats) |

## Project Structure

```
FourSport/
├── frontend/
│   └── src/
│       ├── pages/          # Overall, standings, matchups, teams, team detail
│       └── components/     # Shared UI (sport tabs, status messages)
└── backend/
    ├── src/
    │   ├── config/         # Roster slots, scoring formulas, season lengths
    │   ├── models/         # Player, PlayerScore, Team, Matchup
    │   ├── routes/         # REST API
    │   ├── services/       # Scoring, lineup optimizer, schedules, standings, playoffs, imports
    │   ├── importers/      # Adapters for each external data source
    │   ├── db.js
    │   └── index.js
    ├── scripts/            # Imports, seeding, season replay
    └── test/               # Jest tests and real-data fixtures
```

## Getting Started

Requires **Node.js 18+** and **MongoDB** (local or Atlas).

**1. Install**

```bash
cd backend && npm install
cd ../frontend && npm install
```

**2. Configure the backend**

Copy `backend/.env.example` to `backend/.env` and set your MongoDB connection string:

```
MONGO_URI=mongodb://localhost:27017/foursport
```

**3. Load data** (from `backend/`)

```bash
node scripts/importPlayers.js NFL                    # real NFL players
node scripts/seedAndTest.js                          # 6 test teams, rosters, and a generated season
node scripts/importStats.js NFL 2025 1-17 NFL-2026   # last season's real NFL stats
node scripts/replaySeason.js NFL NFL-2026            # play the NFL season out on real stats
```

**4. Run** (two terminals)

```bash
# backend/
node src/index.js

# frontend/
npm run dev
```

Then open the address Vite prints (usually `http://localhost:5173`). The frontend forwards `/api` requests to the backend on port 3000.

## Scripts

Run from `backend/`.

| Command | What it does |
|---|---|
| `node scripts/importPlayers.js NFL` | Imports or refreshes real players for a sport |
| `node scripts/importStats.js NFL <season> <weeks> [sportSeason]` | Imports real weekly stats, e.g. `NFL 2026 10` or `NFL 2026 1-9` |
| `node scripts/seedAndTest.js` | Creates test teams, deals real players where available (generated ones otherwise), and plays a generated season |
| `node scripts/replaySeason.js NFL NFL-2026` | Rebuilds a sport season's schedule and plays it through the playoffs |
| `node scripts/rescoreSeason.js NFL NFL-2026` | Re-scores a season's regular season matchups after a stats import |
| `npm test` | Runs the Jest test suite |

## API

| Method | Route | Description |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/league` | League settings: sports, season labels, playoff sizes |
| GET / POST | `/api/teams` | List or create teams |
| GET / PUT / DELETE | `/api/teams/:id` | A team with its full roster; update; delete (players are released) |
| GET / POST | `/api/players` | List players (filter by `sport`, `team`, or `freeAgents`) or create one |
| GET / PUT / DELETE | `/api/players/:id` | Get, update, or delete a player |
| GET | `/api/matchups` | List matchups (filter by `sport`, `sportSeason`, `week`, `playoff`) |
| POST | `/api/matchups/score-week` | Score every matchup in one sport's week |
| POST | `/api/matchups/:id/score` | Score one matchup |
| POST | `/api/schedule/:sport/:sportSeason/regular` | Create a regular season schedule |
| POST | `/api/schedule/:sport/:sportSeason/playoffs/next` | Create the next playoff round |
| DELETE | `/api/schedule/:sport/:sportSeason` | Clear a sport season's matchups |
| GET | `/api/standings/:sport/:sportSeason` | Standings, playoff status, and final placement |
| GET | `/api/standings/overall/:year` | Overall placement-points standings |

## Testing

```bash
cd backend && npm test
```

The test suite covers the logic most likely to break quietly:

- **Scoring formulas** for all four sports
- **Lineup optimizer**, including FLEX and utility slot overlap
- **Playoff brackets** for every supported league size, upsets, and tiebreakers
- **Final placement and placement points**, including ties for first
- **Data adapters**, tested against fixtures built from real Sleeper API responses

## Design Decisions

- **Adapters for external data.** Each data source has its own adapter that translates the source's field names and positions into the app's. Switching a sport to a different provider means replacing one file; nothing downstream changes.
- **Raw stats, not the source's fantasy points.** Sleeper reports its own fantasy totals, but they follow Sleeper's default rules. The app stores raw stats and scores them with the league's formula. For example, Sleeper takes 1 point for an interception where this league takes 2.
- **Careful stat mapping.** The source omits zero-value stats and includes overlapping fields (a 59-yard field goal appears in three different fields). The adapter treats missing stats as zero, uses only non-overlapping fields, and tells a shutout apart from a bye week using games played.
- **Playoff state is derived, not stored.** The current bracket, eliminations, and champion are rebuilt from saved playoff matchups, so there's no separate playoff record that can fall out of sync.
- **Imports never touch rosters.** Re-importing players only updates real-world details, so refreshing data can't undo a draft or trade.

## Data Sources

- **[Sleeper API](https://docs.sleeper.com/)** for NFL players and weekly stats. Free, no API key. Weekly stats come from an endpoint outside Sleeper's official documentation, so the adapter and its fixtures are the first place to look if imports break.

## Roadmap

**Done**
- [x] Sport configs and scoring formulas
- [x] Best-ball lineup optimizer
- [x] Schedules, standings, playoff seeding, and placement points
- [x] REST API
- [x] React/Vite frontend
- [x] Real NFL players and weekly stats (Sleeper API)
- [x] Full season replay on real data

**Up next**
- [ ] Multi-league support
- [ ] Player search and free agents page
- [ ] Trading (proposals, 24-hour league review, commissioner override)
- [ ] Draft
- [ ] User accounts and authentication
- [ ] NBA, MLB, and NHL player and stats imports
- [ ] Two-week championship for 6 and 8-team leagues
- [ ] Cloud deployment and live demo

## Development Workflow

Each feature is built on its own branch and merged into `main` when it works.

## License

All rights reserved. This code is shared for portfolio viewing purposes only.
