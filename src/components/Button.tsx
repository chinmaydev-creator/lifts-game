import type { ButtonHTMLAttributes } from 'react'
import './Button.css'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** primary: the main action, in the active team's colour.
   *  secondary: every other choice.
   *  outline: actions to think twice about, such as ending the game. */
  variant?: 'primary' | 'secondary' | 'outline'
}

export function Button({
  variant = 'secondary',
  type = 'button',
  className = '',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`button button--${variant} ${className}`.trim()}
      {...rest}
    />
  )
}
