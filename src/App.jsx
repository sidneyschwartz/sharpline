import { useOdds } from './hooks/useOdds'
import { useAuth } from './hooks/useAuth'
import Header from './components/Header'
import BetCard from './components/BetCard'
import Skeleton from './components/Skeleton'
import LoginScreen from './components/LoginScreen'

function App() {
  const { authenticated, checking, login, logout, lockoutSeconds } = useAuth()
  const { bets, loading, error, lastFetched, refresh } = useOdds()

  const formatTime = (date) =>
    new Date(date).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })

  // Brief loading state while async session validation runs
  if (checking) {
    return (
      <div className="app">
        <div className="app-bg" />
      </div>
    )
  }

  // Gate: show login screen until authenticated
  if (!authenticated) {
    return <LoginScreen onLogin={login} lockoutSeconds={lockoutSeconds} />
  }

  return (
    <div className="app">
      {/* Layered gradient background */}
      <div className="app-bg" />

      {/* Lock / logout button — top-right corner */}
      <button className="lock-btn" onClick={logout} title="Lock &amp; log out">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      </button>

      <div className="app-content">
        <Header />

        {/* Refresh control + last-updated timestamp */}
        <div className="controls">
          <button
            className={`refresh-btn ${loading ? 'loading' : ''}`}
            onClick={refresh}
            disabled={loading}
          >
            <svg
              className="refresh-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 2v6h-6" />
              <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
              <path d="M3 22v-6h6" />
              <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
            </svg>
            {loading ? 'Scanning...' : 'Refresh Odds'}
          </button>

          {lastFetched && (
            <span className="timestamp">
              Last updated {formatTime(lastFetched)}
            </span>
          )}
        </div>

        {/* Error banner */}
        {error && (
          <div className="error-banner">
            <span className="error-icon">!</span>
            {error}
          </div>
        )}

        {/* Section header with bet count */}
        <div className="section-header">
          <h2>Top Edge Bets</h2>
          <span className="badge-count">{loading ? '...' : bets.length}</span>
        </div>

        {/* Main content: skeleton loader → cards → empty state */}
        <div className="bets-grid">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} index={i} />
            ))
          ) : bets.length > 0 ? (
            bets.map((bet, i) => (
              <BetCard key={`${bet.matchup}-${bet.outcome}-${bet.betType}`} bet={bet} index={i} />
            ))
          ) : (
            <div className="empty-state">
              <div className="empty-icon">{'\u2298'}</div>
              <h3>No Positive EV Bets Found</h3>
              <p>
                Markets are efficient right now. Check back closer to game time
                for new edges.
              </p>
            </div>
          )}
        </div>

        <footer className="footer">
          <p>SharpLine v1.0 — For entertainment purposes only</p>
          <p>Odds powered by The Odds API</p>
        </footer>
      </div>
    </div>
  )
}

export default App
