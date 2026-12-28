import { useRef, useState } from 'react'

const EMPTY_FORM = {
  word: '',
  figureOfSpeech: '',
  meaning: '',
  usage: '',
  source: '',
  comments: '',
}

function AddWordView({ initialWord = '', onAddWord }) {
  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    word: initialWord,
  }))
  const [statusMessage, setStatusMessage] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const wordRef = useRef(null)

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (statusMessage) setStatusMessage('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const trimmedWord = form.word.trim()
    if (!trimmedWord || isSaving) {
      wordRef.current?.focus()
      return
    }

    setIsSaving(true)
    setStatusMessage(`Saving “${trimmedWord}”…`)
    try {
      const result = await onAddWord({
        word: trimmedWord,
        figureOfSpeech: form.figureOfSpeech.trim() || 'noun',
        meaning: form.meaning.trim(),
        usage: form.usage.trim(),
        source: form.source.trim(),
        comments: form.comments.trim(),
      })

      if (result.error) {
        setStatusMessage(`Saved locally — ${result.error}`)
      } else if (result.synced) {
        setStatusMessage(`Saved & pushed “${result.entry.word}”`)
      } else {
        setStatusMessage(`Saved “${result.entry.word}” locally`)
      }

      setForm(EMPTY_FORM)
      wordRef.current?.focus()
    } finally {
      setIsSaving(false)
    }
  }

  function handleReset() {
    setForm(EMPTY_FORM)
    setStatusMessage('')
    wordRef.current?.focus()
  }

  const hasContent = Object.values(form).some((value) => value.trim())

  return (
    <section className="add-word" aria-label="Add word">
      <form className="add-word-form" onSubmit={handleSubmit}>
        <div className="field-row">
          <div className="field">
            <label htmlFor="new-word" className="field-label">
              Word
            </label>
            <input
              id="new-word"
              ref={wordRef}
              type="text"
              className="field-input"
              value={form.word}
              onChange={(event) => handleChange('word', event.target.value)}
              placeholder="e.g. Verdure"
              autoComplete="off"
              spellCheck="false"
              autoFocus={!initialWord}
            />
          </div>

          <div className="field">
            <label htmlFor="new-pos" className="field-label">
              Figure of speech
            </label>
            <input
              id="new-pos"
              type="text"
              className="field-input"
              value={form.figureOfSpeech}
              onChange={(event) =>
                handleChange('figureOfSpeech', event.target.value)
              }
              placeholder="noun, verb, adj."
              autoComplete="off"
              autoFocus={Boolean(initialWord)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="new-meaning" className="field-label">
            Meaning
          </label>
          <input
            id="new-meaning"
            type="text"
            className="field-input"
            value={form.meaning}
            onChange={(event) => handleChange('meaning', event.target.value)}
            placeholder="What it means, in your own words"
            autoComplete="off"
          />
        </div>

        <div className="field">
          <label htmlFor="new-usage" className="field-label">
            Usage
          </label>
          <input
            id="new-usage"
            type="text"
            className="field-input"
            value={form.usage}
            onChange={(event) => handleChange('usage', event.target.value)}
            placeholder="A sentence where you encountered it"
            autoComplete="off"
          />
        </div>

        <div className="field">
          <label htmlFor="new-source" className="field-label">
            Source
          </label>
          <input
            id="new-source"
            type="text"
            className="field-input"
            value={form.source}
            onChange={(event) => handleChange('source', event.target.value)}
            placeholder="Book, essay, conversation…"
            autoComplete="off"
          />
        </div>

        <div className="field">
          <label htmlFor="new-comments" className="field-label">
            Comments <span className="field-optional">(optional)</span>
          </label>
          <textarea
            id="new-comments"
            className="field-textarea"
            rows={2}
            value={form.comments}
            onChange={(event) => handleChange('comments', event.target.value)}
            placeholder="Any personal thoughts or connections"
          />
        </div>

        <div className="add-word-footer">
          <span className="add-saved-note" role="status" aria-live="polite">
            {statusMessage}
          </span>
          <div className="add-word-actions">
            {hasContent && (
              <button
                type="button"
                className="text-action"
                onClick={handleReset}
              >
                Clear
              </button>
            )}
            <button
              type="submit"
              className="primary-btn"
              disabled={!form.word.trim() || isSaving}
            >
              {isSaving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </form>
    </section>
  )
}

export default AddWordView
