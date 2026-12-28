import { useEffect, useMemo, useRef, useState } from 'react'
import SearchBar from '../components/SearchBar'
import WordEntry from '../components/WordEntry'
import WordSidebar from '../components/WordSidebar'
import {
  getEntrySenses,
  groupWordsByLetter,
  sortWordsAlphabetically,
} from '../data/words'

function getCambridgeUrl(word) {
  return `https://dictionary.cambridge.org/dictionary/english/${encodeURIComponent(word.trim().toLowerCase())}`
}

function LookupView({
  words,
  userWordIds,
  selectedId,
  onSelectId,
  onNavigateToAdd,
  onEditWord,
  onDeleteWord,
  onDeleteSense,
}) {
  const [query, setQuery] = useState('')
  const inputRef = useRef(null)

  const trimmedQuery = query.trim()

  const matches = useMemo(() => {
    const filtered = !trimmedQuery
      ? words
      : words.filter((entry) => {
          const needle = trimmedQuery.toLowerCase()
          if (entry.word.toLowerCase().includes(needle)) return true
          return getEntrySenses(entry).some((sense) =>
            sense.meaning.toLowerCase().includes(needle),
          )
        })
    return sortWordsAlphabetically(filtered)
  }, [trimmedQuery, words])

  const wordGroups = useMemo(() => groupWordsByLetter(matches), [matches])

  const activeEntry = useMemo(() => {
    if (matches.length === 0) return null
    return matches.find((entry) => entry.id === selectedId) ?? matches[0]
  }, [matches, selectedId])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  function handleSelectEntry(entry) {
    onSelectId(entry.id)
  }

  function handleClear() {
    setQuery('')
    inputRef.current?.focus()
  }

  return (
    <section className="lookup" aria-label="Word lookup">
      <SearchBar
        inputRef={inputRef}
        query={query}
        onChange={(event) => setQuery(event.target.value)}
        onClear={handleClear}
      />

      {matches.length > 0 ? (
        <div className="lookup-grid">
          <WordSidebar
            groups={wordGroups}
            totalCount={matches.length}
            activeId={activeEntry?.id ?? null}
            onSelect={handleSelectEntry}
          />
          {activeEntry && (
            <WordEntry
              entry={activeEntry}
              onEdit={onEditWord}
              onDelete={
                userWordIds.has(activeEntry.id) ? onDeleteWord : undefined
              }
              onDeleteSense={
                userWordIds.has(activeEntry.id) ? onDeleteSense : undefined
              }
            />
          )}
        </div>
      ) : !trimmedQuery ? (
        <div className="empty-lexicon" role="status">
          <img
            src={`${import.meta.env.BASE_URL}tropius.png`}
            alt="Tropius"
            className="empty-lexicon-img"
            width="215"
            height="215"
          />
          <p>Welcome! Add a new word using the + icon</p>
        </div>
      ) : (
        <div className="empty-lexicon" role="status">
          <p>“{trimmedQuery}” isn’t in your lexicon yet.</p>
          <div className="empty-actions">
            <a
              href={getCambridgeUrl(trimmedQuery)}
              target="_blank"
              rel="noreferrer"
              className="text-action"
            >
              Search Cambridge ↗
            </a>
            <button
              type="button"
              className="text-action"
              onClick={() => onNavigateToAdd(trimmedQuery)}
            >
              + Add “{trimmedQuery}”
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

export default LookupView
