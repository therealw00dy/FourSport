// Adds a league to a database query when one is given
//
// Matchup.find({ sport, ...leagueFilter(league) })
// With league: only that league's records
// Without league: no league filter at all. How routes call these services until they move
function leagueFilter(league) {
    return league ? { league } : {};
}

module.exports = { leagueFilter };