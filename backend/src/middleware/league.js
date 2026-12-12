// Sets req.league, so route files do not have to lookup the league themselves

const League = require("../models/League");

// For routes under /api/leagues/:leagueId/...
// Loads the league named in the URL or gives 404 error
async function loadLeague(req, res, next) {
    const league = await League.findById(req.params.leagueId);
    if(!league) {
        return res.status(404).json({ error: "League not found" });
    }
    req.league = league;
    next();
}

module.exports = { loadLeague };