import { useRef, useState } from 'react'
import { LuX } from 'react-icons/lu'
import { getEntrySenses } from '../data/words'

function createEmptySense() {
  return {
    figureOfSpeech: '',
    meaning: '',
    usage: '',
    source: '',
    comments: '',
  }
}

function toEditableSense(sense) {
  return {
    figureOfSpeech: sense.figureOfSpeech ?? '',
    meaning: sense.meaning ?? '',
    usage: sense.usage ?? '',
    source: sense.source ?? '',
    comments: sense.comments ?? '',
  }
}

function AddWordView({
  initialWord = '',
  editingEntry = null,
  onAddWord,
  onUpdateWord,
  onCancel,
}) {
  const isEditing = Boolean(editingEntry)
  const [word, setWord] = useState(() =>
    editingEntry ? (editingEntry.word ?? '') : initialWord,
  )
  const [senses, setSenses] = useState(() =>
    editingEntry
      ? getEntrySenses(editingEntry).map(toEditableSense)
      : [createEmptySense()],
  )
  const [statusMessage, setStatusMessage] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const wordRef = useRef(null)

  function handleWordChange(value) {
    setWord(value)
    if (statusMessage) setStatusMessage('')
  }

  function handleSenseChange(index, field, value) {
    setSenses((prev) =>
      prev.map((sense, idx) =>
        idx === index ? { ...sense, [field]: value } : sense,
      ),
    )
    if (statusMessage) setStatusMessage('')
  }

  function handleAddSense() {
    setSenses((prev) => [...prev, createEmptySense()])
    if (statusMessage) setStatusMessage('')
  }

  function handleRemoveSense(index) {
    setSenses((prev) => prev.filter((_, idx) => idx !== index))
    if (statusMessage) setStatusMessage('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const trimmedWord = word.trim()
    if (!trimmedWord || isSaving) {
      wordRef.current?.focus()
      return
    }

    const cleanedSenses = senses
      .map((sense) => {
        const comments = sense.comments.trim()
        return {
          figureOfSpeech: sense.figureOfSpeech.trim() || 'noun',
          meaning: sense.meaning.trim(),
          usage: sense.usage.trim(),
          source: sense.source.trim(),
          ...(comments ? { comments } : {}),
        }
      })
      .filter(
        (sense, idx) =>
          idx === 0 ||
          sense.meaning ||
          sense.usage ||
          sense.source ||
          sense.comments,
      )

    const payload = {
      word: trimmedWord,
      senses: cleanedSenses,
    }

    setIsSaving(true)
    setStatusMessage(
      isEditing ? `Updating “${trimmedWord}”…` : `Saving “${trimmedWord}”…`,
    )
    try {
      if (isEditing) {
        const result = await onUpdateWord(editingEntry.id, payload)
        if (result.error) {
          setStatusMessage(`Updated locally — ${result.error}`)
        }
        return
      }

      const result = await onAddWord(payload)

      if (result.error) {
        setStatusMessage(`Saved locally — ${result.error}`)
      } else if (result.synced) {
        setStatusMessage(`Saved & pushed “${result.entry.word}”`)
      } else {
        setStatusMessage(`Saved “${result.entry.word}” locally`)
      }

      setWord('')
      setSenses([createEmptySense()])
      wordRef.current?.focus()
    } finally {
      setIsSaving(false)
    }
  }

  function handleReset() {
    setWord('')
    setSenses([createEmptySense()])
    setStatusMessage('')
    wordRef.current?.focus()
  }

  const hasContent =
    Boolean(word.trim()) ||
    senses.some((sense) =>
      Object.values(sense).some((value) => value.trim()),
    )
  const hasMultipleSenses = senses.length > 1

  return (
    <section
      className="add-word"
      aria-label={isEditing ? 'Edit word' : 'Add word'}
    >
      <form className="add-word-form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="new-word" className="field-label">
            Word
          </label>
          <input
            id="new-word"
            ref={wordRef}
            type="text"
            className="field-input"
            value={word}
            onChange={(event) => handleWordChange(event.target.value)}
            placeholder="e.g. Verdure"
            autoComplete="off"
            spellCheck="false"
            autoFocus={isEditing || !initialWord}
          />
        </div>

        {senses.map((sense, idx) => (
          <div
            key={idx}
            className={`sense-block${hasMultipleSenses && idx > 0 ? ' is-additional' : ''}`}
          >
            {hasMultipleSenses && (
              <div className="sense-head">
                <span className="sense-num">{idx + 1}</span>
                <button
                  type="button"
                  className="clear-btn sense-remove-btn"
                  onClick={() => handleRemoveSense(idx)}
                  aria-label={`Remove meaning ${idx + 1}`}
                  title="Remove"
                >
                  <LuX size={14} aria-hidden="true" />
                </button>
              </div>
            )}

            <div className="field-row">
              <div className="field">
                <label htmlFor={`new-pos-${idx}`} className="field-label">
                  Figure of speech
                </label>
                <input
                  id={`new-pos-${idx}`}
                  type="text"
                  className="field-input"
                  value={sense.figureOfSpeech}
                  onChange={(event) =>
                    handleSenseChange(idx, 'figureOfSpeech', event.target.value)
                  }
                  placeholder="noun, verb, adj."
                  autoComplete="off"
                  autoFocus={idx === 0 && !isEditing && Boolean(initialWord)}
                />
              </div>

              <div className="field">
                <label htmlFor={`new-source-${idx}`} className="field-label">
                  Source
                </label>
                <input
                  id={`new-source-${idx}`}
                  type="text"
                  className="field-input"
                  value={sense.source}
                  onChange={(event) =>
                    handleSenseChange(idx, 'source', event.target.value)
                  }
                  placeholder="Book, essay…"
                  autoComplete="off"
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor={`new-meaning-${idx}`} className="field-label">
                Meaning
              </label>
              <input
                id={`new-meaning-${idx}`}
                type="text"
                className="field-input"
                value={sense.meaning}
                onChange={(event) =>
                  handleSenseChange(idx, 'meaning', event.target.value)
                }
                placeholder="What it means, in your own words"
                autoComplete="off"
              />
            </div>

            <div className="field">
              <label htmlFor={`new-usage-${idx}`} className="field-label">
                Usage
              </label>
              <input
                id={`new-usage-${idx}`}
                type="text"
                className="field-input"
                value={sense.usage}
                onChange={(event) =>
                  handleSenseChange(idx, 'usage', event.target.value)
                }
                placeholder="A sentence where you encountered it"
                autoComplete="off"
              />
            </div>

            <div className="field">
              <label htmlFor={`new-comments-${idx}`} className="field-label">
                Comments <span className="field-optional">(optional)</span>
              </label>
              <textarea
                id={`new-comments-${idx}`}
                className="field-textarea"
                rows={2}
                value={sense.comments}
                onChange={(event) =>
                  handleSenseChange(idx, 'comments', event.target.value)
                }
                placeholder="Any personal thoughts or connections"
              />
            </div>
          </div>
        ))}

        <div>
          <button
            type="button"
            className="text-action add-sense-btn"
            onClick={handleAddSense}
          >
            + Add meaning
          </button>
        </div>

        <div className="add-word-footer">
          <span className="add-saved-note" role="status" aria-live="polite">
            {statusMessage}
          </span>
          <div className="add-word-actions">
            {isEditing ? (
              <button
                type="button"
                className="text-action"
                onClick={onCancel}
              >
                Cancel
              </button>
            ) : (
              hasContent && (
                <button
                  type="button"
                  className="text-action"
                  onClick={handleReset}
                >
                  Clear
                </button>
              )
            )}
            <button
              type="submit"
              className="primary-btn"
              disabled={!word.trim() || isSaving}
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
