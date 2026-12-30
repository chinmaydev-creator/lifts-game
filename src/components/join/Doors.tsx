import type { ReactNode } from 'react'
import './Doors.css'

/** The open lift doors, striped in team colours, around the first screens. */
export function Doors({ children }: { children: ReactNode }) {
  return (
    <div className="doors">
      <div className="doors__door" aria-hidden="true" />
      <main className="doors__inside">{children}</main>
      <div className="doors__door" aria-hidden="true" />
    </div>
  )
}
