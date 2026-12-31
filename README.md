# Sambodi Gamers

A responsive, static website in the Clean Scorecard design. No build step is needed.

## Try it locally

Run `npm start`, then open the local address printed in the terminal. An internet connection is needed for the first run of the development server. `npm test` runs the leaderboard tests using Node's built-in test runner.

The default mode includes Sasadhara, Sahan, Malaka, Malindu, Rusiru, and Savindu, each starting at zero wins. Each player has a distinct avatar colour. Record real results to fill the last-three-games section. Demo changes are stored in this browser's local storage and do not sync with other devices. Use Reset demo to restore the six players with zero wins. The untouched old sample roster is upgraded automatically. Existing custom results are preserved and missing default players are added. Demo data is never uploaded when you connect Firebase.

## Connect shared data with Firebase

1. Create a Firebase project and register a Web app.
2. Create a Cloud Firestore database. Choose a suitable region. Do not leave it in test mode.
3. Enable Email/Password in Authentication, then create your admin user in the Firebase console. Copy that user's UID.
4. Replace `REPLACE_WITH_ADMIN_UID` in `firestore.rules` with that UID. Publish the full rules in the Firestore console's Rules tab.
5. In `firebase-config.js`, replace `null` with the web app's Firebase configuration object, and set `adminUid` to the same UID. The web configuration and UID are public identifiers. Never put service account credentials or admin passwords in the repository.
6. Add your GitHub Pages hostname to Firebase Authentication's authorized domains where required.
7. Open the site, sign in, and add your real players through Players. Previous wins are optional. Use a public HTTPS photo URL or leave it blank for initials. You can put photos in an `images` folder in this repository and use their published HTTPS URLs.

Readers can view player names, photos, and game results publicly. Only the configured admin UID can add players, add results, or delete results. To correct a winner or date, delete the incorrect game and record it again. Player editing and deletion are not included in this first version. Changes to an existing player's details must currently be made through the Firebase console.

## Database

`players/{id}`: `id` (string), `name` (string), `photo` (HTTPS URL or empty string), `startingWins` (nonnegative integer).

`games/{id}`: `id` (string), `winnerId` (player ID), `playedAt` (Unix milliseconds), `createdAt` (Unix milliseconds).

Overall wins are calculated from startingWins plus the number of game records for each player. Equal totals share a rank. Latest results are ordered by game time, then creation time. Monopoly and Omi share the same roster and have separate results. New matches store gameType, teams (two pairs of player IDs), and winnerTeam (0 or 1). Both winning players earn one win and the unordered pair earns one pair win. Legacy individual records and starting wins remain in Monopoly. Multiple games per day are supported. Game history shows the latest 50 entries. All entries count toward totals. This small-group version reads the complete collection, which is suitable for a roommate tracker.

## Daily use

Open the site on your phone, sign in as admin, tap Record win, select four different players, the winning team, and game time, then Save result. Connected browsers receive updates automatically. No database dashboard or GitHub commit is needed for daily results.

## Publish free on GitHub Pages

For an existing shared site, publish the updated Firestore rules before deploying the updated frontend.

Upload the project files to your repository. In Settings → Pages, select Deploy from a branch, select your main branch and / (root), then save. Open the published URL after deployment completes. Relative asset paths work on repository Pages URLs. No backend or build command runs on GitHub Pages.

Connect Firebase before publishing if you want shared data. Publishing the default configuration leaves the site in browser-only demo mode. Firebase account setup, rules deployment, and real shared writes must be verified before using it for real results.
