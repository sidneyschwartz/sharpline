/**
 * SharpLine — Expected Value Calculator (FanDuel Focus)
 *
 * Core algorithm for finding positive EV bets on FanDuel:
 * 1. Collect odds from ALL bookmakers for each game/market/outcome
 * 2. Devig each book's market to estimate "true" probabilities
 * 3. Average devigged probs across books → consensus probability
 * 4. Isolate FanDuel's specific odds for each outcome
 * 5. Calculate EV: (true_prob × profit) - ((1 - true_prob) × stake)
 * 6. Surface bets where FanDuel has positive EV AND the best line
 *
 * NOTE: We fetch ALL bookmakers (not just FanDuel) because the consensus
 * probability requires multiple books to be meaningful. A single book's
 * devigged odds can't reveal an edge against itself.
 */

const STAKE = 100 // Normalized $100 stake for all calculations

/**
 * Convert American odds to implied probability.
 *   +150 → 100 / (150 + 100) = 0.400
 *   -150 → 150 / (150 + 100) = 0.600
 */
export function americanToImpliedProb(odds) {
  if (odds > 0) return 100 / (odds + 100)
  return Math.abs(odds) / (Math.abs(odds) + 100)
}

/**
 * Calculate potential profit at American odds on a given stake.
 *   +150 on $100 → $150 profit
 *   -150 on $100 → $66.67 profit
 */
export function potentialProfit(odds, stake = STAKE) {
  if (odds > 0) return (odds / 100) * stake
  return (100 / Math.abs(odds)) * stake
}

/**
 * Format American odds with explicit sign: +150 or -150
 */
export function formatOdds(odds) {
  return odds > 0 ? `+${odds}` : `${odds}`
}

/**
 * Process raw games data from The Odds API and find positive EV bets
 * specifically on FanDuel lines.
 *
 * Only surfaces a bet when:
 *   1. FanDuel offers odds for that outcome
 *   2. FanDuel has the best (highest-paying) line across all books
 *   3. The EV at FanDuel's line is positive vs the market consensus
 *
 * Returns the top 5 FanDuel bets sorted by EV percentage descending.
 */
export function findPositiveEV(gamesData) {
  const FANDUEL_KEY = 'fanduel'
  const allBets = []

  for (const game of gamesData) {
    const { home_team, away_team, bookmakers, commence_time, sport_key } = game

    // Need 2+ bookmakers for consensus, and FanDuel must be among them
    if (!bookmakers || bookmakers.length < 2) continue
    if (!bookmakers.some(b => b.key === FANDUEL_KEY)) continue

    for (const marketKey of ['h2h', 'spreads']) {
      // Collect outcomes across all books, grouped by a composite key.
      // For h2h: key = team name. For spreads: key = "team|point" since
      // -3.5 and -4.5 are fundamentally different bets.
      const groups = {}

      for (const book of bookmakers) {
        const market = book.markets?.find(m => m.key === marketKey)
        if (!market || !market.outcomes) continue

        // Sum of implied probs for this book's market (always > 1 due to vig)
        const totalImplied = market.outcomes.reduce(
          (sum, o) => sum + americanToImpliedProb(o.price), 0
        )

        for (const outcome of market.outcomes) {
          const groupKey = marketKey === 'spreads' && outcome.point != null
            ? `${outcome.name}|${outcome.point}`
            : outcome.name

          if (!groups[groupKey]) {
            groups[groupKey] = {
              name: outcome.name,
              point: outcome.point,
              deviggedProbs: [],
              bestOdds: -Infinity,
              fanduelOdds: null  // Track FanDuel's specific line
            }
          }

          // Devigged probability: raw implied prob / sum removes the vig
          const rawProb = americanToImpliedProb(outcome.price)
          const deviggedProb = rawProb / totalImplied
          groups[groupKey].deviggedProbs.push(deviggedProb)

          // Track the best (highest-paying) odds across ALL books
          if (outcome.price > groups[groupKey].bestOdds) {
            groups[groupKey].bestOdds = outcome.price
          }

          // Capture FanDuel's specific odds for this outcome
          if (book.key === FANDUEL_KEY) {
            groups[groupKey].fanduelOdds = outcome.price
          }
        }
      }

      // Calculate EV only for outcomes where FanDuel has the best line
      for (const data of Object.values(groups)) {
        if (data.deviggedProbs.length < 2) continue
        if (data.fanduelOdds === null) continue       // FanDuel doesn't offer this
        if (data.fanduelOdds < data.bestOdds) continue // Another book is better — skip

        // Consensus "true" probability = mean of all books' devigged probs
        const trueProb =
          data.deviggedProbs.reduce((a, b) => a + b, 0) / data.deviggedProbs.length

        const profit = potentialProfit(data.fanduelOdds, STAKE)
        const impliedProb = americanToImpliedProb(data.fanduelOdds)

        // EV = (true_prob × profit) - ((1 - true_prob) × stake)
        const ev = (trueProb * profit) - ((1 - trueProb) * STAKE)
        const evPercent = (ev / STAKE) * 100

        if (ev > 0) {
          allBets.push({
            sport: sport_key,
            matchup: `${away_team} @ ${home_team}`,
            homeTeam: home_team,
            awayTeam: away_team,
            commenceTime: commence_time,
            betType: marketKey === 'h2h' ? 'Moneyline' : 'Spread',
            outcome: data.name,
            line: data.fanduelOdds,
            point: data.point,
            bookmaker: 'FanDuel',
            ev: Math.round(ev * 100) / 100,
            evPercent: Math.round(evPercent * 100) / 100,
            trueProb: Math.round(trueProb * 1000) / 1000,
            impliedProb: Math.round(impliedProb * 1000) / 1000,
            confidence: evPercent > 5 ? 'High' : evPercent > 2 ? 'Medium' : 'Low',
            numBooks: data.deviggedProbs.length
          })
        }
      }
    }
  }

  // Sort by EV percentage (best edge first), return top 5
  allBets.sort((a, b) => b.evPercent - a.evPercent)
  return allBets.slice(0, 5)
}
