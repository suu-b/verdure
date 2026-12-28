function WordEntry({ entry }) {
  return (
    <article className="entry-card" aria-live="polite">
      <h1 className="entry-word">{entry.word}</h1>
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
