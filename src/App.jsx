import { useEffect, useMemo, useRef, useState } from 'react'
import { LuGithub, LuLayers, LuPlus, LuSearch, LuSettings } from 'react-icons/lu'
import ConfirmModal from './components/ConfirmModal'
import WelcomeModal from './components/WelcomeModal'
import { applyBulkImport, getEntrySenses, mergeLexicons } from './data/words'
import {
  clearConfig,
  commitBulkImport,
  commitNewWord,
  commitWordDelete,
  commitWordUpdate,
  fetchDefaultLexicon,
  fetchLexicon,
  isConfigComplete,
  isSameAsDefaultRepo,
  loadCachedPublicWords,
  loadCachedWords,
  loadConfig,
  loadPreferences,
  saveCachedPublicWords,
  saveCachedWords,
  saveConfig,
  savePreferences,
} from './lib/githubStorage'
import AddWordView from './views/AddWordView'
import LookupView from './views/LookupView'
import QuizView from './views/QuizView'
import SettingsView from './views/SettingsView'
import './App.css'

function App() {
  const [mode, setMode] = useState('lookup')
  const [config, setConfig] = useState(() => loadConfig())
  const [preferences, setPreferences] = useState(() => loadPreferences())
  const [userWords, setUserWords] = useState(() => loadCachedWords() ?? [])
  const [publicWords, setPublicWords] = useState(
    () => loadCachedPublicWords() ?? [],
  )
  const [syncStatus, setSyncStatus] = useState('')
  const [draftWord, setDraftWord] = useState('')
  const [editingEntry, setEditingEntry] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [selectedWordId, setSelectedWordId] = useState(null)
  const [addKey, setAddKey] = useState(0)
  const fileShaRef = useRef(null)

  const usingDefaultOverlay =
    preferences.includeDefaultLexicon && !isSameAsDefaultRepo(config)

  useEffect(() => {
    if (!usingDefaultOverlay) return

    let cancelled = false
    fetchDefaultLexicon()
      .then((words) => {
        if (cancelled) return
        setPublicWords(words)
        saveCachedPublicWords(words)
      })
      .catch(() => {
        return
      })

    return () => {
      cancelled = true
    }
  }, [usingDefaultOverlay])

  useEffect(() => {
    if (!isConfigComplete(config)) return

    let cancelled = false
    fetchLexicon(config)
      .then((result) => {
        if (cancelled) return
        fileShaRef.current = result.sha
        if (result.notFound) {
          setSyncStatus('File not created yet — add a word to create it.')
          return
        }
        setUserWords(result.words)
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

  const visibleWords = useMemo(() => {
    if (!usingDefaultOverlay) return userWords
    return mergeLexicons(userWords, publicWords)
  }, [usingDefaultOverlay, userWords, publicWords])

  const userWordIds = useMemo(
    () => new Set(userWords.map((entry) => entry.id)),
    [userWords],
  )

  async function handleAddWord({ word, senses }) {
    const normalized = word.trim()
    const capitalized =
      normalized.charAt(0).toUpperCase() + normalized.slice(1)
    const entry = {
      id: `${normalized.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
      word: capitalized,
      senses,
    }

    const nextUserWords = [entry, ...userWords]
    setUserWords(nextUserWords)
    saveCachedWords(nextUserWords)
    setSelectedWordId(entry.id)
    setDraftWord('')

    if (!isConfigComplete(config)) {
      return { entry, synced: false, error: null }
    }

    try {
      const committed = await commitNewWord(
        config,
        entry,
        nextUserWords,
        fileShaRef.current,
      )
      fileShaRef.current = committed.sha
      setUserWords(committed.words)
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

  async function handleImportWords(rawEntries, duplicateMode) {
    const imported = applyBulkImport(userWords, rawEntries, duplicateMode)
    const { words: nextUserWords, added, overwritten, skipped, invalid } =
      imported

    if (added + overwritten === 0) {
      return { added, overwritten, skipped, invalid, synced: false, error: null }
    }

    setUserWords(nextUserWords)
    saveCachedWords(nextUserWords)

    if (!isConfigComplete(config)) {
      return { added, overwritten, skipped, invalid, synced: false, error: null }
    }

    const summaryParts = []
    if (added > 0) summaryParts.push(`${added} added`)
    if (overwritten > 0) summaryParts.push(`${overwritten} updated`)
    const summary = summaryParts.join(', ')

    try {
      const committed = await commitBulkImport(
        config,
        nextUserWords,
        fileShaRef.current,
        rawEntries,
        duplicateMode,
        summary,
      )
      fileShaRef.current = committed.sha
      setUserWords(committed.words)
      saveCachedWords(committed.words)
      setSyncStatus(
        `Synced ${committed.words.length} ${committed.words.length === 1 ? 'word' : 'words'}.`,
      )
      return { added, overwritten, skipped, invalid, synced: true, error: null }
    } catch (error) {
      setSyncStatus(error.message)
      return {
        added,
        overwritten,
        skipped,
        invalid,
        synced: false,
        error: error.message,
      }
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

  function handleToggleDefaultLexicon() {
    setPreferences((prev) =>
      savePreferences({
        ...prev,
        includeDefaultLexicon: !prev.includeDefaultLexicon,
      }),
    )
  }

  function handleDismissWelcome(includeDefaultLexicon) {
    setPreferences((prev) =>
      savePreferences({
        ...prev,
        includeDefaultLexicon,
        hasSeenWelcome: true,
      }),
    )
  }

  const showWelcome =
    !preferences.hasSeenWelcome && !isConfigComplete(config)

  async function handleUpdateWord(id, { word, senses }) {
    const normalized = word.trim()
    const capitalized =
      normalized.charAt(0).toUpperCase() + normalized.slice(1)
    const updatedEntry = {
      id,
      word: capitalized,
      senses,
    }

    const existsInUserWords = userWords.some((item) => item.id === id)
    const nextUserWords = existsInUserWords
      ? userWords.map((item) => (item.id === id ? updatedEntry : item))
      : [updatedEntry, ...userWords]

    setUserWords(nextUserWords)
    saveCachedWords(nextUserWords)
    setSelectedWordId(updatedEntry.id)

    if (!isConfigComplete(config)) {
      setEditingEntry(null)
      setMode('lookup')
      return { entry: updatedEntry, synced: false, error: null }
    }

    try {
      const committed = await commitWordUpdate(
        config,
        updatedEntry,
        nextUserWords,
        fileShaRef.current,
      )
      fileShaRef.current = committed.sha
      setUserWords(committed.words)
      saveCachedWords(committed.words)
      setSyncStatus(
        `Synced ${committed.words.length} ${committed.words.length === 1 ? 'word' : 'words'}.`,
      )
      setEditingEntry(null)
      setMode('lookup')
      return { entry: updatedEntry, synced: true, error: null }
    } catch (error) {
      setSyncStatus(error.message)
      return { entry: updatedEntry, synced: false, error: error.message }
    }
  }

  function handleDeleteWord(entry) {
    setPendingDelete({ type: 'entry', entry })
  }

  function handleDeleteSense(entry, senseIndex) {
    const senses = getEntrySenses(entry)
    if (senses.length <= 1) {
      setPendingDelete({ type: 'entry', entry })
      return
    }
    setPendingDelete({ type: 'sense', entry, senseIndex })
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) return
    const target = pendingDelete
    setPendingDelete(null)

    if (target.type === 'entry') {
      const nextUserWords = userWords.filter(
        (item) => item.id !== target.entry.id,
      )
      setUserWords(nextUserWords)
      saveCachedWords(nextUserWords)
      setSelectedWordId((prev) => (prev === target.entry.id ? null : prev))

      if (!isConfigComplete(config)) return

      try {
        const committed = await commitWordDelete(
          config,
          target.entry,
          nextUserWords,
          fileShaRef.current,
        )
        fileShaRef.current = committed.sha
        setUserWords(committed.words)
        saveCachedWords(committed.words)
        setSyncStatus(
          `Synced ${committed.words.length} ${committed.words.length === 1 ? 'word' : 'words'}.`,
        )
      } catch (error) {
        setSyncStatus(error.message)
      }
      return
    }

    const senses = getEntrySenses(target.entry)
    const updatedEntry = {
      id: target.entry.id,
      word: target.entry.word,
      senses: senses.filter((_, idx) => idx !== target.senseIndex),
    }

    const nextUserWords = userWords.map((item) =>
      item.id === target.entry.id ? updatedEntry : item,
    )
    setUserWords(nextUserWords)
    saveCachedWords(nextUserWords)

    if (!isConfigComplete(config)) return

    try {
      const committed = await commitWordUpdate(
        config,
        updatedEntry,
        nextUserWords,
        fileShaRef.current,
      )
      fileShaRef.current = committed.sha
      setUserWords(committed.words)
      saveCachedWords(committed.words)
      setSyncStatus(
        `Synced ${committed.words.length} ${committed.words.length === 1 ? 'word' : 'words'}.`,
      )
    } catch (error) {
      setSyncStatus(error.message)
    }
  }

  function handleEditWord(entry) {
    setEditingEntry(entry)
    setDraftWord('')
    setSelectedWordId(entry.id)
    setAddKey((prev) => prev + 1)
    setMode('add')
  }

  function handleCancelEdit() {
    setEditingEntry(null)
    setMode('lookup')
  }

  function handleOpenAdd(word = '') {
    setEditingEntry(null)
    setDraftWord(word)
    setAddKey((prev) => prev + 1)
    setMode('add')
  }

  return (
    <div className="shell">
      <img
        src={`${import.meta.env.BASE_URL}border.png`}
        alt=""
        aria-hidden="true"
        className="top-border"
      />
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
          <LookupView
            words={visibleWords}
            userWordIds={userWordIds}
            selectedId={selectedWordId}
            onSelectId={setSelectedWordId}
            onNavigateToAdd={handleOpenAdd}
            onEditWord={handleEditWord}
            onDeleteWord={handleDeleteWord}
            onDeleteSense={handleDeleteSense}
          />
        )}
        {mode === 'add' && (
          <AddWordView
            key={addKey}
            initialWord={draftWord}
            editingEntry={editingEntry}
            onAddWord={handleAddWord}
            onUpdateWord={handleUpdateWord}
            onCancel={handleCancelEdit}
          />
        )}
        {mode === 'quiz' && (
          <QuizView
            words={visibleWords}
            onReturnToLookup={() => setMode('lookup')}
          />
        )}
        {mode === 'settings' && (
          <SettingsView
            config={config}
            userWords={userWords}
            syncStatus={syncStatus}
            includeDefaultLexicon={preferences.includeDefaultLexicon}
            onToggleDefaultLexicon={handleToggleDefaultLexicon}
            onSaveConfig={handleSaveConfig}
            onDisconnect={handleDisconnect}
            onImportWords={handleImportWords}
          />
        )}
      </main>

      {showWelcome && (
        <WelcomeModal
          onExplore={() => handleDismissWelcome(true)}
          onStartFresh={() => handleDismissWelcome(false)}
        />
      )}

      {pendingDelete && (
        <ConfirmModal
          title={
            pendingDelete.type === 'entry'
              ? `Delete “${pendingDelete.entry.word}”?`
              : `Delete meaning ${pendingDelete.senseIndex + 1}?`
          }
          message={
            pendingDelete.type === 'entry'
              ? 'This removes the entire entry from your lexicon.'
              : `This removes meaning ${pendingDelete.senseIndex + 1} from “${pendingDelete.entry.word}”.`
          }
          confirmLabel="Delete"
          onConfirm={handleConfirmDelete}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
  )
}

export default App
