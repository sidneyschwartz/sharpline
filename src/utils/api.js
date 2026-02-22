/**
 * SharpLine — Odds API Client (FanDuel Focus)
 *
 * Fetches live odds from The Odds API (v4) for NFL, NBA, and MLB.
 * All requests run concurrently; individual sport failures (e.g. off-season)
 * are handled gracefully so the other sports still surface.
 *
 * We fetch ALL US bookmakers (not just FanDuel) because the EV calculator
 * needs multiple books to establish a consensus "true" probability.
 * FanDuel-only filtering happens in ev.js at the calculation layer.
 */

const BASE_URL = 'https://api.the-odds-api.com/v4/sports'
const API_KEY = import.meta.env.VITE_ODDS_API_KEY

// Sports to scan — The Odds API will return empty arrays for off-season sports
const SPORTS = [
  'americanfootball_nfl',
  'basketball_nba',
  'baseball_mlb'
]

/**
 * Fetch odds for a single sport from The Odds API.
 * Returns an array of game objects with bookmaker odds.
 */
async function fetchSportOdds(sport) {
  const params = new URLSearchParams({
    apiKey: API_KEY,
    regions: 'us',
    markets: 'h2h,spreads',
    oddsFormat: 'american'
  })

  const res = await fetch(`${BASE_URL}/${sport}/odds/?${params}`)

  if (!res.ok) {
    if (res.status === 401) throw new Error('Invalid API key')
    if (res.status === 429) throw new Error('API rate limit reached — try again later')
    if (res.status === 422) return [] // Sport not in season or invalid params
    throw new Error(`API error (${res.status})`)
  }

  return res.json()
}

/**
 * Fetch odds for all configured sports concurrently.
 * Returns a flat array of all games across all sports.
 */
export async function fetchAllOdds() {
  if (!API_KEY) {
    throw new Error('Missing API key — add VITE_ODDS_API_KEY to your .env file')
  }

  // Fire all requests concurrently; allSettled lets us handle partial failures
  const results = await Promise.allSettled(
    SPORTS.map(sport => fetchSportOdds(sport))
  )

  const allGames = []
  const errors = []

  for (const result of results) {
    if (result.status === 'fulfilled') {
      allGames.push(...result.value)
    } else {
      errors.push(result.reason.message)
    }
  }

  // Only throw if ALL requests failed — partial data is still useful
  if (allGames.length === 0 && errors.length > 0) {
    throw new Error(errors[0])
  }

  return allGames
}
