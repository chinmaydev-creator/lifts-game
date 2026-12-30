import { useEffect, useRef, useState } from 'react'
import { TEAM_COLOURS, teamTheme, type TeamColour } from '../../theme/teamColours'
import './ColourPicker.css'

type ColourPickerProps = {
  label: string
  colour: TeamColour
  onChange: (colour: TeamColour) => void
}

const nameOf = (colour: string) => colour[0].toUpperCase() + colour.slice(1)

/** A small lift in the team's colour. Tapping it opens the palette. */
export function ColourPicker({ label, colour, onChange }: ColourPickerProps) {
  const [open, setOpen] = useState(false)
  const picker = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (event: Event) => {
      if (!picker.current?.contains(event.target as Node)) setOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      picker.current?.querySelector('button')?.focus()
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('focusin', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('focusin', close)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  return (
    <div className="colour-picker" ref={picker}>
      <button
        type="button"
        className="colour-picker__lift"
        aria-label={`${label}: ${nameOf(colour)}`}
        aria-expanded={open}
        title="Change colour"
        onClick={() => setOpen(!open)}
      />
      {open && (
        <div className="colour-picker__palette" role="group" aria-label={label}>
          {(Object.keys(TEAM_COLOURS) as TeamColour[]).map((other) => (
            <button
              key={other}
              type="button"
              aria-label={nameOf(other)}
              aria-pressed={other === colour}
              style={teamTheme(other)}
              onClick={() => {
                onChange(other)
                setOpen(false)
                picker.current?.querySelector('button')?.focus()
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}
