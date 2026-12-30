import type { TeamColour } from '../theme/teamColours'

export type Team = {
  id: string
  name: string
  colour: TeamColour
  floor: number
}
