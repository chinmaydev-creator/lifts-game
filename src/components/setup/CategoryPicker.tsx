import { sameText } from '../../game/importQuestions'
import { TRIVIA_CATEGORIES } from '../../online/triviaDb'
import type { TriviaQueue } from './useTriviaQueue'
import './CategoryPicker.css'

type CategoryPickerProps = {
  /** Each category with how many questions it has. */
  categories: [string, number][]
  leftOut: string[]
  onChange: (leftOut: string[]) => void
  trivia: TriviaQueue
}

/** The categories in the game, and ready-made ones to add with one tap. */
export function CategoryPicker({
  categories,
  leftOut,
  onChange,
  trivia,
}: CategoryPickerProps) {
  const have = new Set(categories.map(([category]) => sameText(category)))
  const more = TRIVIA_CATEGORIES.filter(({ name }) => !have.has(sameText(name)))

  return (
    <div className="category-picker">
      {categories.length === 0 && <p>No categories yet. Add some below.</p>}
      <div className="category-picker__chips">
        {categories.map(([category, count]) => (
          <label key={category} className="category-picker__chip">
            <input
              type="checkbox"
              checked={!leftOut.includes(category)}
              onChange={(event) =>
                onChange(
                  event.target.checked
                    ? leftOut.filter((name) => name !== category)
                    : [...leftOut, category],
                )
              }
            />
            {category} <span>{count}</span>
          </label>
        ))}
      </div>

      {more.length > 0 && (
        <>
          <h3>Add more, mostly international</h3>
          <div className="category-picker__chips">
            {more.map((category) => {
              const waiting = trivia.waiting.includes(category.id)
              return (
                <button
                  key={category.id}
                  type="button"
                  className="category-picker__chip category-picker__chip--add"
                  disabled={waiting}
                  onClick={() => trivia.add(category)}
                >
                  {category.name}
                  {waiting && <span> adding…</span>}
                </button>
              )
            })}
          </div>
        </>
      )}
      <p className="category-picker__status" role="status">
        {trivia.message}
      </p>
      <p className="category-picker__credit">
        Each adds up to {trivia.amount} questions from{' '}
        <a href="https://opentdb.com" target="_blank" rel="noreferrer">
          Open Trivia Database
        </a>
        ,{' '}
        <a
          href="https://creativecommons.org/licenses/by-sa/4.0/"
          target="_blank"
          rel="noreferrer"
        >
          CC BY-SA 4.0
        </a>
        .
      </p>
    </div>
  )
}
