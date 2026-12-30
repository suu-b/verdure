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

function makeWordId(word, seed) {
  return `${word.toLowerCase().replace(/\s+/g, '-')}-${seed}`
}

export function applyBulkImport(
  existingWords,
  rawEntries,
  duplicateMode = 'skip',
) {
  const now = Date.now()
  const byWord = new Map()
  const result = []

  for (const entry of existingWords) {
    if (!entry || typeof entry.word !== 'string' || !entry.word.trim()) continue
    const normalized = normalizeEntry(entry)
    const key = normalized.word.trim().toLowerCase()
    if (!byWord.has(key)) {
      byWord.set(key, result.length)
      result.push(normalized)
    }
  }

  let added = 0
  let overwritten = 0
  let skipped = 0
  let invalid = 0

  rawEntries.forEach((raw, idx) => {
    if (!raw || typeof raw !== 'object' || typeof raw.word !== 'string') {
      invalid += 1
      return
    }
    const trimmedWord = raw.word.trim()
    if (!trimmedWord) {
      invalid += 1
      return
    }

    const capitalized =
      trimmedWord.charAt(0).toUpperCase() + trimmedWord.slice(1)
    const key = trimmedWord.toLowerCase()
    const senses = getEntrySenses(raw)

    if (byWord.has(key)) {
      if (duplicateMode === 'overwrite') {
        const targetIndex = byWord.get(key)
        const existing = result[targetIndex]
        result[targetIndex] = {
          id: existing.id,
          word: capitalized,
          senses,
        }
        overwritten += 1
      } else {
        skipped += 1
      }
      return
    }

    const rawId =
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : makeWordId(trimmedWord, `${now}-${idx}`)

    const nextEntry = {
      id: rawId,
      word: capitalized,
      senses,
    }
    byWord.set(key, result.length)
    result.push(nextEntry)
    added += 1
  })

  return { words: result, added, overwritten, skipped, invalid }
}
