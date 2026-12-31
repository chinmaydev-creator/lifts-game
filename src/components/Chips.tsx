import { useId } from 'react'
import './Chips.css'

type ChipsProps<T extends string | number> = {
  label: string
  options: readonly T[]
  value: T
  onChange: (value: T) => void
}

/** A row of choices where one is always picked. */
export function Chips<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: ChipsProps<T>) {
  const name = useId()
  return (
    <fieldset className="chips">
      <legend>{label}</legend>
      {options.map((option) => (
        <label key={option}>
          <input
            type="radio"
            name={name}
            checked={value === option}
            onChange={() => onChange(option)}
          />
          {option}
        </label>
      ))}
    </fieldset>
  )
}
