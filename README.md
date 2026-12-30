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

## Publishing

Every push to `main` checks the game and publishes it to GitHub Pages. The
published game uses the Firebase settings in `.env.live`. After changing
`database.rules.json`, paste it into the Firebase console too, under Realtime
Database > Rules.
