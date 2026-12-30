import type { CSSProperties } from 'react'

/**
 * Every team gets one colour and keeps it on every screen.
 * `fill` is the lift colour. `text` is a darker shade, readable on white.
 */
export const TEAM_COLOURS = {
  coral: { fill: '#ff9c8f', text: '#b23a2b' },
  yellow: { fill: '#ffd45c', text: '#7a5600' },
  blue: { fill: '#7db2ff', text: '#1f5fc4' },
  green: { fill: '#6fd6a3', text: '#0f7046' },
  violet: { fill: '#c3a6ff', text: '#6b3fc0' },
  teal: { fill: '#6fd3db', text: '#0b6570' },
} as const

export type TeamColour = keyof typeof TEAM_COLOURS

/**
 * Put this on any element's `style` and everything inside it uses the team's
 * colour, through the CSS variables --team-fill and --team-text.
 */
export function teamTheme(colour: TeamColour): CSSProperties {
  const { fill, text } = TEAM_COLOURS[colour]
  return { '--team-fill': fill, '--team-text': text } as CSSProperties
}
