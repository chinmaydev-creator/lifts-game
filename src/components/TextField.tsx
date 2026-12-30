import { useId, type InputHTMLAttributes } from 'react'
import './TextField.css'

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  /** What needs fixing, shown under the box. */
  error?: string
}

export function TextField({ label, error, className = '', ...rest }: TextFieldProps) {
  const id = useId()
  return (
    <div className={`text-field ${className}`.trim()}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        autoComplete="off"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...rest}
      />
      <p id={`${id}-error`} className="text-field__error" role="alert">
        {error}
      </p>
    </div>
  )
}
