import { LuX } from 'react-icons/lu'

function SearchBar({
  inputRef,
  query,
  onChange,
  onClear,
}) {
  return (
    <div className="search-shell">
      <label htmlFor="lexicon-search" className="sr-only">
        Look up a word in your lexicon
      </label>
      <input
        id="lexicon-search"
        ref={inputRef}
        type="text"
        className="search-input"
        value={query}
        onChange={onChange}
        placeholder="What does ... mean?"
        autoComplete="off"
        spellCheck="false"
      />
      {query.trim() && (
        <button
          type="button"
          className="clear-btn"
          onClick={onClear}
          aria-label="Clear search"
          title="Clear"
        >
          <LuX size={15} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

export default SearchBar
