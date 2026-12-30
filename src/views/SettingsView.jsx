import { useMemo, useRef, useState } from 'react'
import { LuEye, LuEyeOff, LuUpload, LuX } from 'react-icons/lu'
import { applyBulkImport } from '../data/words'

const FORMAT_EXAMPLE = `[
  {
    "word": "Verdure",
    "senses": [
      {
        "figureOfSpeech": "noun",
        "meaning": "Lush green vegetation.",
        "usage": "The hillside returned to verdure.",
        "source": "A novel",
        "comments": "optional"
      }
    ]
  }
]`

function sanitizeRepo(value) {
  return value
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/^github\.com\//i, '')
    .replace(/\.git$/i, '')
}

function formatImportSummary({ added, overwritten, skipped, invalid }) {
  const parts = []
  if (added > 0) parts.push(`${added} new`)
  if (overwritten > 0) parts.push(`${overwritten} overwritten`)
  if (skipped > 0) parts.push(`${skipped} skipped`)
  if (invalid > 0) parts.push(`${invalid} invalid`)
  return parts.length > 0 ? parts.join(' · ') : 'No entries found'
}

function SettingsView({
  config,
  userWords,
  syncStatus,
  includeDefaultLexicon,
  onToggleDefaultLexicon,
  onSaveConfig,
  onDisconnect,
  onImportWords,
}) {
  const [form, setForm] = useState(config)
  const [showToken, setShowToken] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [localError, setLocalError] = useState('')

  const [duplicateMode, setDuplicateMode] = useState('skip')
  const [selectedFile, setSelectedFile] = useState(null)
  const [parsedEntries, setParsedEntries] = useState(null)
  const [importStatus, setImportStatus] = useState('')
  const [importError, setImportError] = useState('')
  const [isImporting, setIsImporting] = useState(false)
  const fileInputRef = useRef(null)

  const preview = useMemo(() => {
    if (!parsedEntries) return null
    return applyBulkImport(userWords, parsedEntries, duplicateMode)
  }, [userWords, parsedEntries, duplicateMode])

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

  function handleClearFile() {
    setSelectedFile(null)
    setParsedEntries(null)
    setImportError('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  async function handleFileChange(event) {
    const file = event.target.files?.[0]
    setImportStatus('')
    setImportError('')
    if (!file) {
      handleClearFile()
      return
    }

    setSelectedFile(file.name)
    try {
      const text = await file.text()
      const data = JSON.parse(text)
      if (!Array.isArray(data)) {
        setParsedEntries(null)
        setImportError('JSON file must contain an array of word entries.')
        return
      }
      setParsedEntries(data)
    } catch {
      setParsedEntries(null)
      setImportError('Could not parse JSON file.')
    }
  }

  async function handleImport() {
    if (!parsedEntries || !preview || isImporting) return
    const totalChanged = preview.added + preview.overwritten
    if (totalChanged === 0) return

    setIsImporting(true)
    setImportError('')
    setImportStatus('Importing…')
    try {
      const result = await onImportWords(parsedEntries, duplicateMode)
      const summary = formatImportSummary(result)
      if (result.error) {
        setImportStatus(`Imported locally (${summary}) — ${result.error}`)
      } else if (result.synced) {
        setImportStatus(`Imported & pushed · ${summary}`)
      } else {
        setImportStatus(`Imported locally · ${summary}`)
      }
      handleClearFile()
    } finally {
      setIsImporting(false)
    }
  }

  const isConnected = Boolean(config.repo && config.token)
  const statusText = localError || syncStatus
  const canImport =
    Boolean(preview) && preview.added + preview.overwritten > 0 && !isImporting
  const importNote = importError || (preview ? formatImportSummary(preview) : importStatus)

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

      <div className="import-section">
        <div className="import-head">
          <span className="field-label">Import JSON</span>
          <div
            className="dup-toggle"
            role="group"
            aria-label="Duplicate word handling"
          >
            <button
              type="button"
              className={`dup-btn${duplicateMode === 'skip' ? ' is-active' : ''}`}
              onClick={() => setDuplicateMode('skip')}
              aria-pressed={duplicateMode === 'skip'}
            >
              Skip
            </button>
            <span className="dup-sep" aria-hidden="true">
              /
            </span>
            <button
              type="button"
              className={`dup-btn${duplicateMode === 'overwrite' ? ' is-active' : ''}`}
              onClick={() => setDuplicateMode('overwrite')}
              aria-pressed={duplicateMode === 'overwrite'}
            >
              Overwrite
            </button>
          </div>
        </div>

        <div className="file-picker">
          <input
            ref={fileInputRef}
            id="import-json-file"
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={handleFileChange}
          />
          <label htmlFor="import-json-file" className="file-picker-label">
            <LuUpload size={15} aria-hidden="true" />
            <span>{selectedFile || 'Choose .json file'}</span>
          </label>
          {selectedFile && (
            <button
              type="button"
              className="compound-action"
              onClick={handleClearFile}
              aria-label="Clear selected file"
              title="Clear"
            >
              <LuX size={15} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="add-word-footer">
          <span className="add-saved-note" role="status" aria-live="polite">
            {importNote}
          </span>
          <div className="add-word-actions">
            <button
              type="button"
              className="primary-btn"
              onClick={handleImport}
              disabled={!canImport}
            >
              {isImporting ? 'Importing…' : 'Import'}
            </button>
          </div>
        </div>

        <details className="format-hint">
          <summary className="format-hint-summary">Expected format</summary>
          <pre className="format-hint-code">{FORMAT_EXAMPLE}</pre>
          <p className="settings-note">
            Flat entries without <code>senses</code> also work.
          </p>
        </details>
      </div>
    </section>
  )
}

export default SettingsView
