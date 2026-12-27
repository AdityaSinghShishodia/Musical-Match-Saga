# Support

Thanks for playing and contributing to Musical Match Saga. This guide explains where to get help, answers common questions, and lists first checks when the game does not load or play as expected.

## Getting support

Search existing issues before opening a new one. For a bug report, include your browser and device, the level or screen involved, what you expected, what happened, and clear steps to reproduce it. A screenshot or short recording helps when the board state matters. Do not include passwords or other private information.

For contribution questions, read CONTRIBUTING.md first and comment on the relevant issue so work is not duplicated.

## FAQ

### How do I play?

Swap adjacent notes and symbols to make matches, clear the board, and complete each level objective before time runs out. Special tiles can help clear larger groups.

### Does the game work on mobile?

Yes. The game is designed for desktop and mobile browsers. If touch input feels unresponsive, try a current browser and check that the page is fully loaded.

### How do I run the project locally?

Clone the repository, install dependencies with `npm install`, then start the development server with `npm start`. Run `npm test` for the Jest test suite.

### Where should I suggest a new level or feature?

Open an issue with the idea, the player problem it solves, and any example board or sketch that explains the proposal.

## Troubleshooting

### The page is blank or the board does not appear

1. Refresh the page and wait for assets to finish loading.
2. Try a private window to rule out a browser extension.
3. Clear the site cache if an older version may be stored.
4. Check the browser console for errors and include them in a bug report.

### Sound does not play

Browsers often block audio until you interact with the page. Click or tap the game first, check the in-game sound setting, and confirm the device is not muted.

### A swap does not register

Make sure you are swapping adjacent tiles and that an animation is not still running. On touch screens, try a short swipe rather than a long drag.

### Local setup fails

Confirm Node.js and npm are installed, delete `node_modules` only if dependency installation is corrupted, then run `npm install` again. Include the exact command and error text when asking for help.
