export default function Loading() {
  return (
    <div className="global-loader">
      <div className="loader-content">
        <div className="loader-logo">
          <div className="loader-dot" />
          <span className="loader-text">FlowTrack</span>
        </div>
        <div className="loader-bar-container">
          <div className="loader-bar-fill" />
        </div>
        <p className="loader-msg">Synchronizing your growth…</p>
      </div>
    </div>
  )
}
