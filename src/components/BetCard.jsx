import { formatOdds } from '../utils/ev'

/** Sport display metadata — label + accent color */
const SPORT_META = {
  americanfootball_nfl: { label: 'NFL', color: '#4ade80' },
  basketball_nba:       { label: 'NBA', color: '#f97316' },
  baseball_mlb:         { label: 'MLB', color: '#60a5fa' }
}

/** Confidence badge styles mapped to EV thresholds */
const CONFIDENCE_META = {
  High:   { label: 'HIGH', className: 'badge-high' },
  Medium: { label: 'MED',  className: 'badge-med' },
  Low:    { label: 'LOW',  className: 'badge-low' }
}

/**
 * Individual bet card displaying:
 * - FanDuel badge + sport + bet type tags
 * - Confidence badge with glow animation
 * - Matchup and game time
 * - Hero EV percentage with gradient text
 * - Detail rows: pick, line, edge comparison
 */
function BetCard({ bet, index }) {
  const sport = SPORT_META[bet.sport] || { label: bet.sport, color: '#94a3b8' }
  const conf = CONFIDENCE_META[bet.confidence] || CONFIDENCE_META.Low

  const formatTime = (iso) => {
    const d = new Date(iso)
    return (
      d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) +
      ' \u00B7 ' +
      d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
    )
  }

  // For spreads, show the point value alongside the team name
  const pickDisplay =
    bet.betType === 'Spread' && bet.point != null
      ? `${bet.outcome} ${bet.point > 0 ? '+' : ''}${bet.point}`
      : bet.outcome

  return (
    <div className="bet-card" style={{ animationDelay: `${index * 0.08}s` }}>
      <div className="card-glow" />

      {/* Tags row: FanDuel badge, sport, bet type, confidence */}
      <div className="card-header">
        <div className="card-tags">
          <span className="fd-badge">FD</span>
          <span
            className="sport-tag"
            style={{
              color: sport.color,
              backgroundColor: sport.color + '1a',
              borderColor: sport.color + '33'
            }}
          >
            {sport.label}
          </span>
          <span className="type-tag">{bet.betType}</span>
        </div>
        <span className={`confidence-badge ${conf.className}`}>
          <span className="badge-dot" />
          {conf.label}
        </span>
      </div>

      {/* Matchup + game time */}
      <div className="card-matchup">
        <h3>{bet.matchup}</h3>
        <span className="card-time">{formatTime(bet.commenceTime)}</span>
      </div>

      {/* Hero EV score — the star of the card */}
      <div className="card-ev">
        <span className="ev-value">+{bet.evPercent.toFixed(1)}%</span>
        <span className="ev-label">EV Score on FanDuel</span>
      </div>

      {/* Bet details grid */}
      <div className="card-details">
        <div className="detail-row">
          <span className="detail-label">Pick</span>
          <span className="detail-value pick-value">{pickDisplay}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Line</span>
          <span className="detail-value mono">{formatOdds(bet.line)}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Edge</span>
          <span className="detail-value mono">
            {(bet.trueProb * 100).toFixed(1)}% vs {(bet.impliedProb * 100).toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  )
}

export default BetCard
