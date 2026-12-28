import { useState } from 'react'
import { LuEye, LuEyeOff } from 'react-icons/lu'

function sanitizeRepo(value) {
  return value
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/^github\.com\//i, '')
    .replace(/\.git$/i, '')
}

function SettingsView({
  config,
  syncStatus,
  includeDefaultLexicon,
  onToggleDefaultLexicon,
  onSaveConfig,
  onDisconnect,
}) {
  const [form, setForm] = useState(config)
  const [showToken, setShowToken] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [localError, setLocalError] = useState('')

  function handleChange(field, value) {
    const nextValue = field === 'repo' ? sanitizeRepo(value) : value
    setForm((prev) => ({ ...prev, [field]: nextValue }))
    if (localError) setLocalError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const repo = sanitizeRepo(form.repo).trim().replace(/^\/+|\/+$/g, '')
    const token = form.token.trim()

    if (!/^[^/\s]+\/[^/\s]+$/.test(repo)) {
      setLocalError('Enter owner/repo separated by a slash.')
      return
    }
    if (!token) {
      setLocalError('Enter a GitHub token.')
      return
    }

    setIsSaving(true)
    setLocalError('')
    try {
      await onSaveConfig({
        repo,
        branch: form.branch.trim() || 'main',
        path: form.path.trim() || 'verdure/lexicon.json',
        token,
      })
    } finally {
      setIsSaving(false)
    }
  }

  const isConnected = Boolean(config.repo && config.token)
  const statusText = localError || syncStatus

  return (
    <section className="settings" aria-label="Storage settings">
      <div className="pref-row">
        <span className="field-label">Show default lexicon</span>
        <button
          type="button"
          role="switch"
          aria-checked={includeDefaultLexicon}
          className={`pref-toggle${includeDefaultLexicon ? ' is-on' : ''}`}
          onClick={onToggleDefaultLexicon}
        >
          <span className="pref-toggle-thumb" />
        </button>
      </div>

      <form className="settings-form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="gh-repo" className="field-label">
            Repository
          </label>
          <div className="compound-input">
            <span className="compound-prefix" aria-hidden="true">
              github.com/
            </span>
            <input
              id="gh-repo"
              type="text"
              className="compound-field"
              value={form.repo}
              onChange={(event) => handleChange('repo', event.target.value)}
              placeholder="owner/repo"
              autoComplete="off"
              spellCheck="false"
              autoFocus
            />
          </div>
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="gh-path" className="field-label">
              File path
            </label>
            <input
              id="gh-path"
              type="text"
              className="field-input"
              value={form.path}
              onChange={(event) => handleChange('path', event.target.value)}
              placeholder="verdure/lexicon.json"
              autoComplete="off"
              spellCheck="false"
            />
          </div>

          <div className="field">
            <label htmlFor="gh-branch" className="field-label">
              Branch
            </label>
            <input
              id="gh-branch"
              type="text"
              className="field-input"
              value={form.branch}
              onChange={(event) => handleChange('branch', event.target.value)}
              placeholder="main"
              autoComplete="off"
              spellCheck="false"
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="gh-token" className="field-label">
            GitHub token
          </label>
          <div className="compound-input">
            <input
              id="gh-token"
              type={showToken ? 'text' : 'password'}
              className="compound-field compound-field-padded"
              value={form.token}
              onChange={(event) => handleChange('token', event.target.value)}
              placeholder="github_pat_…"
              autoComplete="off"
              spellCheck="false"
            />
            <button
              type="button"
              className="compound-action"
              onClick={() => setShowToken((prev) => !prev)}
              aria-label={showToken ? 'Hide token' : 'Show token'}
              title={showToken ? 'Hide token' : 'Show token'}
            >
              {showToken ? (
                <LuEyeOff size={15} aria-hidden="true" />
              ) : (
                <LuEye size={15} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <p className="settings-note">Stored locally in this browser.</p>

        <div className="add-word-footer">
          <span className="add-saved-note" role="status" aria-live="polite">
            {statusText}
          </span>
          <div className="add-word-actions">
            {isConnected && (
              <button
                type="button"
                className="text-action"
                onClick={onDisconnect}
              >
                Disconnect
              </button>
            )}
            <button
              type="submit"
              className="primary-btn"
              disabled={isSaving}
            >
              {isSaving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </form>
    </section>
  )
}

export default SettingsView
