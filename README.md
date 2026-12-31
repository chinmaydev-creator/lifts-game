# Lifts

A quiz game where every correct answer moves your team's lift up. The first
team to reach the winning floor wins.

- `npm install`, then `npm run dev` to run it
- `npm run build` to check types and make the release files
- `npm run lint` to check the code
- `npm test` to check the game rules
- `npm run emulators` to run a local copy of Firebase, needed to try joining a
  game without a Firebase account. Needs Java 25 or newer.
- `npm run test:rules` to check the database rules (also needs Java)

Needs Node.js 24.12 or newer.

`src/game` holds the rules: change points and times in `rules.ts`.
`src/online` holds joining: `rooms.ts` is the only file that talks to Firebase.
`database.rules.json` decides who may change what.
`src/theme` holds the team colours. `src/components` holds one component and
its CSS per pair of files.

## Rules

`src/game/rules.ts` has every number. Each of the other teams can tap one option for
2 points, from when the team reveals them until 10 seconds after it is done. Twice a game, a team can take a timed challenge instead of a question, for
15 points.

Questions are easy in the bottom third of the building, medium in the middle
and hard in the top third.

## Questions

`src/game/indianQuestions.ts` holds the built-in Indian questions and current
affairs. Change `PACK_VERSION` when you edit it, so organisers get the update.


Organisers add questions under "Add or edit questions", and they are saved in
that browser. They can be typed in, imported from a spreadsheet, or downloaded
from [Open Trivia Database](https://opentdb.com), which is licensed under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Publishing

The game is hosted on Firebase Hosting, using the settings in `.env.live`.

1. `npx firebase login`, once on each computer
2. `npm run publish:live`, which checks the game, then publishes it together
   with the database rules
