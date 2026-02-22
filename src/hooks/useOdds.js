import { useState, useEffect, useCallback } from 'react'
import { fetchAllOdds } from '../utils/api'
import { findPositiveEV } from '../utils/ev'

/**
 * Custom hook that manages the full odds pipeline:
 * fetch → calculate EV → surface top bets.
 *
 * Returns { bets, loading, error, lastFetched, refresh }
 */
export function useOdds() {
  const [bets, setBets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [lastFetched, setLastFetched] = useState(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const games = await fetchAllOdds()
      const edges = findPositiveEV(games)
      setBets(edges)
      setLastFetched(new Date())
    } catch (err) {
      // Map upstream errors to safe, known strings — never render raw API text
      const SAFE_ERRORS = {
        'Invalid API key': 'Authentication failed. Check your API key.',
        'API rate limit reached — try again later': 'Rate limit reached. Try again later.',
        'Missing API key — add VITE_ODDS_API_KEY to your .env file': 'API key not configured.',
      }
      setError(SAFE_ERRORS[err.message] || 'An unexpected error occurred. Please try again.')
      setBets([])
    } finally {
      setLoading(false)
    }
  }, [])

  // Fetch on mount
  useEffect(() => { refresh() }, [refresh])

  return { bets, loading, error, lastFetched, refresh }
}
