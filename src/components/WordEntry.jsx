import { LuPencil, LuTrash2 } from 'react-icons/lu'
import { getEntrySenses } from '../data/words'

function WordEntry({ entry, onEdit, onDelete, onDeleteSense }) {
  const senses = getEntrySenses(entry)
  const hasMultiple = senses.length > 1

  return (
    <article className="entry-card" aria-live="polite">
      <div className="entry-head">
        <h1 className="entry-word">{entry.word}</h1>
        <div className="entry-actions">
          {onEdit && (
            <button
              type="button"
              className="entry-icon-btn"
              onClick={() => onEdit(entry)}
              aria-label={`Edit ${entry.word}`}
              title="Edit"
            >
              <LuPencil size={15} aria-hidden="true" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              className="entry-icon-btn"
              onClick={() => onDelete(entry)}
              aria-label={`Delete ${entry.word}`}
              title="Delete entry"
            >
              <LuTrash2 size={15} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {senses.map((sense, idx) => (
        <div
          key={idx}
          className={`entry-sense${hasMultiple && idx > 0 ? ' is-additional' : ''}`}
        >
          {(sense.figureOfSpeech || hasMultiple) && (
            <div className="entry-sense-head">
              <p className="entry-pos">
                {hasMultiple && (
                  <span className="entry-sense-num">{idx + 1}. </span>
                )}
                {sense.figureOfSpeech}
              </p>
              {hasMultiple && onDeleteSense && (
                <button
                  type="button"
                  className="entry-icon-btn entry-sense-delete-btn"
                  onClick={() => onDeleteSense(entry, idx)}
                  aria-label={`Delete meaning ${idx + 1} of ${entry.word}`}
                  title="Delete meaning"
                >
                  <LuTrash2 size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          )}
          {sense.meaning && <p className="entry-meaning">{sense.meaning}</p>}
          {sense.usage && <p className="entry-usage">'{sense.usage}'</p>}
          {sense.comments && <p className="entry-comments">{sense.comments}</p>}
          {sense.source && (
            <p className="entry-source">
              from <em>{sense.source}</em>
            </p>
          )}
        </div>
      ))}
    </article>
  )
}

export default WordEntry
