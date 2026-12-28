function WordSidebar({
  groups,
  totalCount,
  activeId,
  onSelect,
}) {
  return (
    <aside className="word-index" aria-label="Lexicon words">
      <div className="index-total">
        {totalCount} {totalCount === 1 ? 'word' : 'words'}
      </div>
      <div className="word-groups">
        {groups.map(({ letter, entries }) => (
          <div key={letter} className="word-group">
            <div className="word-group-letter" aria-hidden="true">
              {letter}
            </div>
            <ul className="word-list">
              {entries.map((entry) => {
                const isActive = activeId === entry.id
                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      className={`word-row${isActive ? ' is-active' : ''}`}
                      onClick={() => onSelect(entry)}
                      aria-current={isActive ? 'true' : undefined}
                    >
                      {entry.word}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
    </aside>
  )
}

export default WordSidebar
