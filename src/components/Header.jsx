/**
 * App header with gradient logo and tagline.
 * The "LINE" portion uses the signature green→blue gradient.
 */
function Header() {
  return (
    <header className="header">
      <div className="logo-group">
        <h1 className="logo">
          <span className="logo-sharp">SHARP</span>
          <span className="logo-line">LINE</span>
        </h1>
        <div className="logo-accent" />
      </div>
      <p className="tagline">Real-time edge detection across NFL, NBA &amp; MLB</p>
    </header>
  )
}

export default Header
