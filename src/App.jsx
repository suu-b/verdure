import { useEffect, useRef, useState } from 'react'
import { LuGithub, LuLayers, LuPlus, LuSearch, LuSettings } from 'react-icons/lu'
import {
  clearConfig,
  commitNewWord,
  fetchLexicon,
  isConfigComplete,
  loadCachedWords,
  loadConfig,
  saveCachedWords,
  saveConfig,
} from './lib/githubStorage'
import AddWordView from './views/AddWordView'
import LookupView from './views/LookupView'
import QuizView from './views/QuizView'
import SettingsView from './views/SettingsView'
import './App.css'

function App() {
  const [mode, setMode] = useState('lookup')
  const [config, setConfig] = useState(() => loadConfig())
  const [words, setWords] = useState(() => loadCachedWords() ?? [])
  const [syncStatus, setSyncStatus] = useState('')
  const [draftWord, setDraftWord] = useState('')
  const [addKey, setAddKey] = useState(0)
  const fileShaRef = useRef(null)

  useEffect(() => {
    if (!isConfigComplete(config)) return

    let cancelled = false
    fetchLexicon(config)
      .then((result) => {
        if (cancelled) return
        fileShaRef.current = result.sha
        if (result.notFound) {
          setSyncStatus('File not created yet - add a word to create it.')
          return
        }
        setWords(result.words)
        saveCachedWords(result.words)
        setSyncStatus(
          `Synced ${result.words.length} ${result.words.length === 1 ? 'word' : 'words'}.`,
        )
      })
      .catch((error) => {
        if (cancelled) return
        setSyncStatus(error.message)
      })

    return () => {
      cancelled = true
    }
  }, [config])

  async function handleAddWord({
    word,
    figureOfSpeech,
    meaning,
    usage,
    source,
    comments,
  }) {
    const normalized = word.trim()
    const capitalized =
      normalized.charAt(0).toUpperCase() + normalized.slice(1)
    const entry = {
      id: `${normalized.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
      word: capitalized,
      figureOfSpeech,
      meaning,
      usage,
      source,
      ...(comments ? { comments } : {}),
    }

    const nextWords = [entry, ...words]
    setWords(nextWords)
    saveCachedWords(nextWords)
    setDraftWord('')

    if (!isConfigComplete(config)) {
      return { entry, synced: false, error: null }
    }

    try {
      const committed = await commitNewWord(
        config,
        entry,
        nextWords,
        fileShaRef.current,
      )
      fileShaRef.current = committed.sha
      setWords(committed.words)
      saveCachedWords(committed.words)
      setSyncStatus(
        `Synced ${committed.words.length} ${committed.words.length === 1 ? 'word' : 'words'}.`,
      )
      return { entry, synced: true, error: null }
    } catch (error) {
      setSyncStatus(error.message)
      return { entry, synced: false, error: error.message }
    }
  }

  function handleSaveConfig(nextConfig) {
    const saved = saveConfig(nextConfig)
    fileShaRef.current = null
    setSyncStatus('Syncing…')
    setConfig(saved)
  }

  function handleDisconnect() {
    clearConfig()
    fileShaRef.current = null
    setConfig(loadConfig())
    setSyncStatus('Disconnected — using local cache.')
  }

  function handleOpenAdd(word = '') {
    setDraftWord(word)
    setAddKey((prev) => prev + 1)
    setMode('add')
  }

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-name">Verdure</span>
          <a
            href="https://github.com/suu-b/verdure"
            target="_blank"
            rel="noreferrer"
            className="brand-link"
            aria-label="Verdure on GitHub"
            title="GitHub"
          >
            <LuGithub size={16} aria-hidden="true" />
          </a>
        </div>

        <nav className="mode-switch" aria-label="Primary mode">
          <button
            type="button"
            className={`mode-btn${mode === 'lookup' ? ' is-active' : ''}`}
            onClick={() => setMode('lookup')}
            aria-label="Lookup"
            title="Lookup"
            aria-current={mode === 'lookup' ? 'page' : undefined}
          >
            <LuSearch size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`mode-btn${mode === 'add' ? ' is-active' : ''}`}
            onClick={() => handleOpenAdd('')}
            aria-label="Add word"
            title="Add word"
            aria-current={mode === 'add' ? 'page' : undefined}
          >
            <LuPlus size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`mode-btn${mode === 'quiz' ? ' is-active' : ''}`}
            onClick={() => setMode('quiz')}
            aria-label="Quiz"
            title="Quiz"
            aria-current={mode === 'quiz' ? 'page' : undefined}
          >
            <LuLayers size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`mode-btn${mode === 'settings' ? ' is-active' : ''}`}
            onClick={() => setMode('settings')}
            aria-label="Settings"
            title="Storage settings"
            aria-current={mode === 'settings' ? 'page' : undefined}
          >
            <LuSettings size={16} aria-hidden="true" />
          </button>
        </nav>
      </header>

      <main className="main-content">
        {mode === 'lookup' && (
          <LookupView words={words} onNavigateToAdd={handleOpenAdd} />
        )}
        {mode === 'add' && (
          <AddWordView
            key={addKey}
            initialWord={draftWord}
            onAddWord={handleAddWord}
          />
        )}
        {mode === 'quiz' && (
          <QuizView
            words={words}
            onReturnToLookup={() => setMode('lookup')}
          />
        )}
        {mode === 'settings' && (
          <SettingsView
            config={config}
            syncStatus={syncStatus}
            onSaveConfig={handleSaveConfig}
            onDisconnect={handleDisconnect}
          />
        )}
      </main>
    </div>
  )
}

export default App
