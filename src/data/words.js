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
    if (key) merged.set(key, entry)
  }

  for (const entry of userWords) {
    const key = entry.word?.trim().toLowerCase()
    if (key) merged.set(key, entry)
  }

  return Array.from(merged.values())
}
