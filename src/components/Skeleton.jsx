/**
 * Loading skeleton that mimics the BetCard layout.
 * Uses a shimmer animation for a premium loading feel.
 */
function Skeleton({ index }) {
  return (
    <div className="skeleton-card" style={{ animationDelay: `${index * 0.08}s` }}>
      <div className="skeleton-header">
        <div className="skeleton-line w-20" />
        <div className="skeleton-line w-16" />
      </div>
      <div className="skeleton-body">
        <div className="skeleton-line w-70" />
        <div className="skeleton-line w-40" />
      </div>
      <div className="skeleton-ev">
        <div className="skeleton-circle" />
      </div>
      <div className="skeleton-details">
        <div className="skeleton-line w-full" />
        <div className="skeleton-line w-full" />
        <div className="skeleton-line w-80" />
        <div className="skeleton-line w-60" />
      </div>
    </div>
  )
}

export default Skeleton
