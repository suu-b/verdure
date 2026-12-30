import { applyBulkImport } from '../data/words'

const CONFIG_KEY = 'verdure.githubConfig'
const CACHE_KEY = 'verdure.wordsCache'
const PUBLIC_CACHE_KEY = 'verdure.publicWordsCache'
const PREFS_KEY = 'verdure.preferences'
const DEFAULT_BRANCH = 'main'
const DEFAULT_PATH = 'verdure/lexicon.json'

export const DEFAULT_LEXICON = {
  repo: 'suu-b/shbhmt_archive',
  branch: 'main',
  path: 'verdure/lexicon.json',
  rawUrl: 'https://raw.githubusercontent.com/suu-b/shbhmt_archive/main/verdure/lexicon.json',
}

function encodePath(path) {
  return path
    .split('/')
    .filter(Boolean)
    .map(encodeURIComponent)
    .join('/')
}

function encodeBase64(text) {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function decodeBase64(base64) {
  const clean = base64.replace(/\s/g, '')
  const binary = atob(clean)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new TextDecoder().decode(bytes)
}

function getHeaders(token) {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
  }
}

function parseErrorMessage(response, data) {
  if (response.status === 401) return 'Invalid GitHub token.'
  if (response.status === 403) return 'Token lacks permission for this repo.'
  if (data && typeof data.message === 'string') return data.message
  return `GitHub request failed (${response.status}).`
}

export function normalizeConfig(raw) {
  if (!raw || typeof raw !== 'object') {
    return {
      repo: '',
      branch: DEFAULT_BRANCH,
      path: DEFAULT_PATH,
      token: '',
    }
  }

  return {
    repo: typeof raw.repo === 'string' ? raw.repo.trim().replace(/^\/+|\/+$/g, '') : '',
    branch: typeof raw.branch === 'string' && raw.branch.trim() ? raw.branch.trim() : DEFAULT_BRANCH,
    path: typeof raw.path === 'string' && raw.path.trim() ? raw.path.trim().replace(/^\/+/, '') : DEFAULT_PATH,
    token: typeof raw.token === 'string' ? raw.token.trim() : '',
  }
}

export function isConfigComplete(config) {
  return Boolean(config && config.repo.includes('/') && config.token && config.path)
}

export function isSameAsDefaultRepo(config) {
  if (!isConfigComplete(config)) return false
  return (
    config.repo.toLowerCase() === DEFAULT_LEXICON.repo.toLowerCase() &&
    config.branch === DEFAULT_LEXICON.branch &&
    config.path === DEFAULT_LEXICON.path
  )
}

export function loadPreferences() {
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    if (!raw) {
      return { includeDefaultLexicon: true, hasSeenWelcome: false }
    }
    const parsed = JSON.parse(raw)
    return {
      includeDefaultLexicon:
        typeof parsed?.includeDefaultLexicon === 'boolean'
          ? parsed.includeDefaultLexicon
          : true,
      hasSeenWelcome: Boolean(parsed?.hasSeenWelcome),
    }
  } catch {
    return { includeDefaultLexicon: true, hasSeenWelcome: false }
  }
}

export function savePreferences(prefs) {
  const normalized = {
    includeDefaultLexicon: Boolean(prefs?.includeDefaultLexicon),
    hasSeenWelcome: Boolean(prefs?.hasSeenWelcome),
  }
  localStorage.setItem(PREFS_KEY, JSON.stringify(normalized))
  return normalized
}

export function loadCachedPublicWords() {
  try {
    const raw = localStorage.getItem(PUBLIC_CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function saveCachedPublicWords(words) {
  try {
    localStorage.setItem(PUBLIC_CACHE_KEY, JSON.stringify(words))
  } catch {
    return
  }
}

export async function fetchDefaultLexicon() {
  const response = await fetch(DEFAULT_LEXICON.rawUrl, { method: 'GET' })
  if (!response.ok) {
    throw new Error(`Failed to load default lexicon (${response.status}).`)
  }
  const parsed = await response.json()
  if (!Array.isArray(parsed)) {
    throw new Error('Default lexicon must be a JSON array.')
  }
  return parsed
}

export function loadConfig() {
  try {
    const raw = localStorage.getItem(CONFIG_KEY)
    return normalizeConfig(raw ? JSON.parse(raw) : null)
  } catch {
    return normalizeConfig(null)
  }
}

export function saveConfig(config) {
  const normalized = normalizeConfig(config)
  localStorage.setItem(CONFIG_KEY, JSON.stringify(normalized))
  return normalized
}

export function clearConfig() {
  localStorage.removeItem(CONFIG_KEY)
}

export function loadCachedWords() {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function saveCachedWords(words) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(words))
  } catch {
    return
  }
}

export async function fetchLexicon(config) {
  const { repo, branch, path, token } = normalizeConfig(config)
  const url = `https://api.github.com/repos/${repo}/contents/${encodePath(path)}?ref=${encodeURIComponent(branch)}`

  const response = await fetch(url, {
    method: 'GET',
    headers: getHeaders(token),
    cache: 'no-store',
  })

  if (response.status === 404) {
    const repoResponse = await fetch(`https://api.github.com/repos/${repo}`, {
      method: 'GET',
      headers: getHeaders(token),
      cache: 'no-store',
    })
    const repoData = await repoResponse.json().catch(() => null)
    if (repoResponse.status === 404) {
      throw new Error('Repo not found or token lacks access.')
    }
    if (!repoResponse.ok) {
      throw new Error(parseErrorMessage(repoResponse, repoData))
    }

    const branchResponse = await fetch(
      `https://api.github.com/repos/${repo}/branches/${encodeURIComponent(branch)}`,
      {
        method: 'GET',
        headers: getHeaders(token),
        cache: 'no-store',
      },
    )
    if (branchResponse.status === 404) {
      const listResponse = await fetch(
        `https://api.github.com/repos/${repo}/branches?per_page=1`,
        {
          method: 'GET',
          headers: getHeaders(token),
          cache: 'no-store',
        },
      )
      const listData = await listResponse.json().catch(() => null)
      const isEmptyRepo =
        listResponse.ok && Array.isArray(listData) && listData.length === 0
      if (!isEmptyRepo) {
        throw new Error(`Branch “${branch}” not found.`)
      }
    }

    return { words: [], sha: null, notFound: true }
  }

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(parseErrorMessage(response, data))
  }

  if (!data || typeof data.content !== 'string') {
    throw new Error('Unexpected response from GitHub.')
  }

  let parsed
  try {
    parsed = JSON.parse(decodeBase64(data.content))
  } catch {
    throw new Error(`${path} does not contain valid JSON.`)
  }

  if (!Array.isArray(parsed)) {
    throw new Error(`${path} must contain a JSON array of words.`)
  }

  return { words: parsed, sha: data.sha, notFound: false }
}

async function putLexicon(config, words, sha, commitMessage) {
  const { repo, branch, path, token } = normalizeConfig(config)
  const url = `https://api.github.com/repos/${repo}/contents/${encodePath(path)}`

  const body = {
    message: commitMessage,
    content: encodeBase64(`${JSON.stringify(words, null, 2)}\n`),
    branch,
    ...(sha ? { sha } : {}),
  }

  const response = await fetch(url, {
    method: 'PUT',
    headers: {
      ...getHeaders(token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  const data = await response.json().catch(() => null)
  return { response, data }
}

async function commitLexicon(config, nextWords, currentSha, message, mergeLatest) {
  const { response, data } = await putLexicon(config, nextWords, currentSha, message)

  if (response.ok) {
    return {
      words: nextWords,
      sha: data?.content?.sha ?? currentSha,
    }
  }

  if (response.status === 409 || response.status === 422) {
    const latest = await fetchLexicon(config)
    const merged = mergeLatest(latest.words)
    const retry = await putLexicon(config, merged, latest.sha, message)
    if (!retry.response.ok) {
      throw new Error(parseErrorMessage(retry.response, retry.data))
    }
    return {
      words: merged,
      sha: retry.data?.content?.sha ?? latest.sha,
    }
  }

  throw new Error(parseErrorMessage(response, data))
}

export async function commitNewWord(config, entry, currentWords, currentSha) {
  return commitLexicon(
    config,
    currentWords,
    currentSha,
    `add: ${entry.word}`,
    (latestWords) =>
      latestWords.some((item) => item.id === entry.id)
        ? latestWords
        : [entry, ...latestWords],
  )
}

export async function commitWordUpdate(config, entry, currentWords, currentSha) {
  return commitLexicon(
    config,
    currentWords,
    currentSha,
    `edit: ${entry.word}`,
    (latestWords) => {
      const exists = latestWords.some((item) => item.id === entry.id)
      return exists
        ? latestWords.map((item) => (item.id === entry.id ? entry : item))
        : [entry, ...latestWords]
    },
  )
}

export async function commitWordDelete(
  config,
  entry,
  currentWords,
  currentSha,
) {
  return commitLexicon(
    config,
    currentWords,
    currentSha,
    `delete: ${entry.word}`,
    (latestWords) => latestWords.filter((item) => item.id !== entry.id),
  )
}

export async function commitBulkImport(
  config,
  nextWords,
  currentSha,
  rawEntries,
  duplicateMode,
  summary,
) {
  return commitLexicon(
    config,
    nextWords,
    currentSha,
    `import: ${summary}`,
    (latestWords) =>
      applyBulkImport(latestWords, rawEntries, duplicateMode).words,
  )
}
