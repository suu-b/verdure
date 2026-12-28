function WelcomeModal({ onExplore, onStartFresh }) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-title"
      onClick={onExplore}
    >
      <div
        className="modal-card"
        onClick={(event) => event.stopPropagation()}
      >
        <img
          src={`${import.meta.env.BASE_URL}tropius.png`}
          alt="Tropius"
          className="modal-img"
          width="76"
          height="76"
        />
        <h2 id="welcome-title" className="modal-title">
          Welcome to Verdure
        </h2>
        <p className="modal-copy">
          Import a curated, growing lexicon or start your own. You can toggle
          this anytime in settings.
        </p>
        <div className="modal-actions">
          <button
            type="button"
            className="text-action"
            onClick={onStartFresh}
          >
            Start own
          </button>
          <button type="button" className="primary-btn" onClick={onExplore}>
            Import
          </button>
        </div>
      </div>
    </div>
  )
}

export default WelcomeModal
