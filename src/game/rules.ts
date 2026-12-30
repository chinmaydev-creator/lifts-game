/** Every number in the game rules. Change one here to change the game. */
export const RULES = {
  points: {
    /** A correct answer before the options are shown. */
    full: 10,
    /** Extra for answering quickly. */
    bonus: 5,
    /** A correct answer after revealing the options. */
    withOptions: 5,
    /** Lost for a wrong answer or running out of time. */
    penalty: 5,
  },
  seconds: {
    category: 15,
    question: 30,
    /** Answer within this long to earn the bonus. */
    bonus: 10,
    reveal: 5,
    /** With the options, or without them if the team keeps going. */
    extra: 30,
  },
  maxTeams: 6,
  maxPlayersPerTeam: 2,
} as const
