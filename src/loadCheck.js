// Tells the player when the game hasn't started. This is a plain script, not a
// module, so that it still runs when the game's modules can't load. It keeps to
// older syntax, because an old browser is one of the reasons for that.
// script.js marks the page as ready and hides the message again.
(function () {
  const WAIT_AFTER_LOAD_MS = 5000;
  const gameScripts = document.currentScript.src.replace('loadCheck.js', '');

  function showMessage() {
    if (document.documentElement.dataset.gameReady) { return; }
    document.getElementById('loadError').classList.remove('hidden');
  }

  // A script that fails to load doesn't bubble its error, so catch it on the way
  // down. Errors from pictures or browser extensions say nothing about the game.
  window.addEventListener('error', (event) => {
    const source = event.filename || (event.target.tagName === 'SCRIPT' ? event.target.src : '');
    if (source.startsWith(gameScripts)) { showMessage(); }
  }, true);

  window.addEventListener('load', () => { setTimeout(showMessage, WAIT_AFTER_LOAD_MS); });
})();
