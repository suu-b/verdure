import { useState } from 'react'
import { LuCheck, LuX } from 'react-icons/lu'
import { getEntrySenses } from '../data/words'

function shuffle(items) {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function pickMeaning(entry) {
  const meanings = getEntrySenses(entry)
    .map((sense) => sense.meaning)
    .filter(Boolean)
  if (meanings.length === 0) return ''
  return meanings[Math.floor(Math.random() * meanings.length)]
}

function buildQuestions(words) {
  const withMeanings = words
    .map((entry) => ({
      entry,
      meaning: pickMeaning(entry),
    }))
    .filter((item) => item.meaning)

  return shuffle(withMeanings).map((target) => {
    const distractors = shuffle(
      withMeanings.filter((item) => item.entry.id !== target.entry.id),
    ).slice(0, 2)

    return {
      entry: target.entry,
      options: shuffle([target, ...distractors]).map((option) => ({
        id: option.entry.id,
        meaning: option.meaning,
      })),
    }
  })
}

function QuizView({ words, onReturnToLookup }) {
  const [questions, setQuestions] = useState(() => buildQuestions(words))
  const [index, setIndex] = useState(0)
  const [selectedId, setSelectedId] = useState(null)

  const isRoundComplete = index >= questions.length
  const current = questions[index]

  function handleSelect(optionId) {
    if (selectedId !== null || !current) return
    setSelectedId(optionId)
  }

  function handleNext() {
    setIndex((prev) => prev + 1)
    setSelectedId(null)
  }

  function handleRestart() {
    setQuestions(buildQuestions(words))
    setIndex(0)
    setSelectedId(null)
  }

  if (questions.length === 0) {
    return (
      <section className="quiz" aria-label="Lexicon quiz">
        <div className="entry-card">
          <p className="entry-meaning">Add a few words first to start a quiz.</p>
        </div>
      </section>
    )
  }

  if (isRoundComplete) {
    return (
      <section className="quiz" aria-label="Quiz complete">
        <div className="entry-card quiz-summary">
          <h1 className="entry-word">Done</h1>
          <div className="quiz-actions quiz-summary-actions">
            <button
              type="button"
              className="text-action"
              onClick={onReturnToLookup}
            >
              Back
            </button>
            <button type="button" className="primary-btn" onClick={handleRestart}>
              Again
            </button>
          </div>
        </div>
      </section>
    )
  }

  const hasAnswered = selectedId !== null
  const isLast = index === questions.length - 1
  const isCorrectSelection = selectedId === current.entry.id

  return (
    <section className="quiz" aria-label="Lexicon quiz">
      <article className="entry-card quiz-prompt" aria-live="polite">
        <h1 className="entry-word">{current.entry.word}</h1>
      </article>

      <div className="quiz-options" role="group" aria-label="Choose the meaning">
        {current.options.map((option) => {
          const isCorrect = option.id === current.entry.id
          const isSelected = option.id === selectedId

          let stateClass = ''
          if (hasAnswered) {
            if (isCorrect) stateClass = ' is-correct'
            else if (isSelected) stateClass = ' is-wrong'
            else stateClass = ' is-dimmed'
          }

          return (
            <button
              key={option.id}
              type="button"
              className={`quiz-option${stateClass}`}
              onClick={() => handleSelect(option.id)}
              disabled={hasAnswered}
            >
              <span className="quiz-option-content">
                <span className="quiz-option-bullet" aria-hidden="true">
                  •
                </span>
                <span>{option.meaning}</span>
              </span>
              {hasAnswered && (
                <span className="quiz-option-icon" aria-hidden="true">
                  {isCorrect ? <LuCheck size={16} /> : <LuX size={16} />}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {hasAnswered && (
        <div className="quiz-footer">
          <span className="quiz-feedback" aria-live="polite">
            {isCorrectSelection ? 'Correct' : 'Missed'}
          </span>
          <button type="button" className="primary-btn" onClick={handleNext}>
            {isLast ? 'Finish' : 'Next'}
          </button>
        </div>
      )}
    </section>
  )
}

export default QuizView
