import { expect, it } from 'vitest'
import { createGame, gameReducer } from './gameReducer'
import { toPublicGame } from './publicGame'
import { SAMPLE_QUESTIONS } from './sampleQuestions'

const secret = (id: string) => SAMPLE_QUESTIONS.find((q) => q.id === id)!

it('hides the options and answer until they should be shown', () => {
  let game = createGame({
    teams: [{ id: 't1', name: 'Team X', colour: 'coral' }],
    winningFloor: 50,
    questions: SAMPLE_QUESTIONS,
    now: 0,
  })
  const sent = () => JSON.stringify(toPublicGame(game))
  const { answer, options } = secret('science-1')

  game = gameReducer(game, {
    type: 'chooseCategory', teamId: 't1', category: 'Science', now: 0, random: 0,
  })
  for (const option of options) expect(sent()).not.toContain(option)

  game = gameReducer(game, { type: 'timeUp', now: 30_000, random: 0 })
  expect(game.turn.phase).toBe('keepGoing')
  for (const option of options) expect(sent()).not.toContain(option)

  game = gameReducer(game, { type: 'activateOptions', teamId: 't1', now: 30_000 })
  expect(toPublicGame(game).turn.question).toEqual({
    category: 'Science',
    text: secret('science-1').text,
    options,
  })

  game = gameReducer(game, { type: 'timeUp', now: 60_000, random: 0 })
  expect(toPublicGame(game).turn.question?.answer).toBe(answer)
  expect(sent()).not.toContain(secret('science-2').text)
})
