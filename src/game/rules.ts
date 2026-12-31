/** Every number in the game rules. Change one here to change the game. */
export const RULES = {
  points: {
    /** A correct answer before the options are shown. */
    full: 10,
    /** Extra for answering quickly. */
    bonus: 5,
    /** A correct answer after activating the options. */
    withOptions: 5,
    /** Lost for a wrong answer or running out of time. */
    penalty: 5,
    /** For each of the other teams that taps the right option. */
    others: 2,
    /** For completing a challenge. Failing one costs nothing. */
    challenge: 15,
  },
  seconds: {
    category: 15,
    question: 30,
    /** Answer within this long to earn the bonus. */
    bonus: 10,
    /** The team can activate the options after this long. */
    unlockOptions: 10,
    /** More time once the options are activated, or after the first 30s. */
    extra: 30,
    /** How long the other teams get once the team has answered. */
    others: 10,
  },
  /** How many categories a team can pick from on each turn. */
  categoriesPerTurn: 4,
  /** How long a challenge can be. The first is suggested. */
  challengeSeconds: [60, 30, 90, 120],
  /** How many challenges each team can take in a game. */
  challengesPerTeam: 2,
  maxTeams: 6,
  maxPlayersPerTeam: 2,
} as const
