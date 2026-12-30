import './CategoryPicker.css'

type CategoryPickerProps = {
  /** Each category with how many questions it has. */
  categories: [string, number][]
  leftOut: string[]
  onChange: (leftOut: string[]) => void
}

export function CategoryPicker({ categories, leftOut, onChange }: CategoryPickerProps) {
  if (categories.length === 0) {
    return <p className="category-picker">No questions yet. Add some to play.</p>
  }
  return (
    <div className="category-picker">
      {categories.map(([category, count]) => (
        <label key={category}>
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
          {category} <span>({count})</span>
        </label>
      ))}
    </div>
  )
}
