# Support

Thanks for playing and contributing to Musical Match Saga. This guide explains where to get help, answers common questions, and lists first checks when the game does not load or play as expected.

## Getting support

Search the [existing issues](https://github.com/hannahro15/Musical-Match-Saga/issues) before opening a new one. For a bug report, include your browser and device, the level or screen involved, what you expected, what happened, and clear steps to reproduce it. A screenshot or short recording helps when the board state matters. Do not include passwords or other private information.

For contribution questions, read the [contributing guide](CONTRIBUTING.md) first and comment on the relevant issue so work is not duplicated.

## FAQ

### How do I play?

Swap neighbouring tiles to line up three or more of the same instrument, and collect the instruments shown in the level objectives before your moves or time run out. The timer can be turned off, and Zen mode removes the move and time limits altogether. Special tiles can help clear larger groups.

### Does the game work on mobile?

Yes. The game is designed for desktop and mobile browsers. If touch input feels unresponsive, try a current browser and check that the page is fully loaded.

### How do I run the project locally?

Follow [Getting Started in the README](README.md#getting-started) — it covers cloning the repository, installing the development dependencies, and starting a local web server. Node.js has to be version 24 or 26, and it is only needed for the tests and the linter.

### Where should I suggest a new level or feature?

Open an issue with the idea, the player problem it solves, and any example board or sketch that explains the proposal. Please wait for a reply before writing any code, so the approach can be agreed first, as the [contributing guide](CONTRIBUTING.md) asks.

## Troubleshooting

### The page is blank or the board does not appear

1. Do a hard refresh (Ctrl+Shift+R, or Cmd+Shift+R on a Mac) and wait for assets to finish loading.
2. Try a private window to rule out a browser extension.
3. Check the browser console for errors and include them in a bug report.

Do not clear the site's data to fix this: clearing it deletes your saved game, Best Score, achievements and leaderboard. If an older version may be stored, a hard refresh (step 1) is the safe first check.

### A swap does not register

Make sure you are swapping adjacent tiles and that an animation is not still running. Any swipe of 20px or more works. If a swap does not make a match, the tiles slide back — that is expected, so try a different swap.

### Local setup fails

Confirm Node.js 24 or 26 and npm are installed, delete `node_modules` only if dependency installation is corrupted, then run `npm install` again. Include the exact command and error text when asking for help.
