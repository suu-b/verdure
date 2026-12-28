import { LuPencil } from 'react-icons/lu'

function WordEntry({ entry, onEdit }) {
  return (
    <article className="entry-card" aria-live="polite">
      <div className="entry-head">
        <h1 className="entry-word">{entry.word}</h1>
        {onEdit && (
          <button
            type="button"
            className="entry-edit-btn"
            onClick={() => onEdit(entry)}
            aria-label={`Edit ${entry.word}`}
            title="Edit"
          >
            <LuPencil size={15} aria-hidden="true" />
          </button>
        )}
      </div>
      <p className="entry-pos">{entry.figureOfSpeech}</p>
      <p className="entry-meaning">{entry.meaning}</p>
      {entry.usage && <p className="entry-usage">'{entry.usage}'</p>}
      {entry.comments && <p className="entry-comments">{entry.comments}</p>}
      {entry.source && (
        <p className="entry-source">
          from <em>{entry.source}</em>
        </p>
      )}
    </article>
  )
}

export default WordEntry
