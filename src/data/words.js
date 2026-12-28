function cleanSense(raw) {
  const comments = typeof raw?.comments === 'string' ? raw.comments.trim() : ''
  return {
    figureOfSpeech:
      typeof raw?.figureOfSpeech === 'string' ? raw.figureOfSpeech.trim() : '',
    meaning: typeof raw?.meaning === 'string' ? raw.meaning.trim() : '',
    usage: typeof raw?.usage === 'string' ? raw.usage.trim() : '',
    source: typeof raw?.source === 'string' ? raw.source.trim() : '',
    ...(comments ? { comments } : {}),
  }
}

export function getEntrySenses(entry) {
  if (!entry) return []
  if (Array.isArray(entry.senses) && entry.senses.length > 0) {
    return entry.senses.map(cleanSense)
  }
  return [cleanSense(entry)]
}

export function normalizeEntry(entry) {
  return {
    id: entry.id,
    word: entry.word,
    senses: getEntrySenses(entry),
  }
}

export function sortWordsAlphabetically(words) {
  return [...words].sort((a, b) =>
    a.word.localeCompare(b.word, undefined, { sensitivity: 'base' }),
  )
}

export function groupWordsByLetter(words) {
  const grouped = new Map()

  for (const entry of sortWordsAlphabetically(words)) {
    const letter = entry.word.charAt(0).toUpperCase() || '#'
    if (!grouped.has(letter)) {
      grouped.set(letter, [])
    }
    grouped.get(letter).push(entry)
  }

  return Array.from(grouped.entries()).map(([letter, entries]) => ({
    letter,
    entries,
  }))
}

export function mergeLexicons(userWords, publicWords) {
  const merged = new Map()

  for (const entry of publicWords) {
    const key = entry.word?.trim().toLowerCase()
    if (key) merged.set(key, normalizeEntry(entry))
  }

  for (const entry of userWords) {
    const key = entry.word?.trim().toLowerCase()
    if (key) merged.set(key, normalizeEntry(entry))
  }

  return Array.from(merged.values())
}
