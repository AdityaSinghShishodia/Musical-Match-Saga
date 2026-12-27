/**
 * @jest-environment jsdom
 */
let showTutorial;
let hideTutorialOverlay;
let utils;
let hasTutorialCompleted;
let markTutorialCompleted;
let resetTutorialStatus;
let TUTORIAL_COMPLETED_KEY;
let gameState;

describe('guided tutorial', () => {
  beforeEach(async () => {
    jest.resetModules();
    document.body.innerHTML = '<div id="gameBoard"></div><div id="sr-announcer"></div>';
    localStorage.clear();
    ({ showTutorial, hideTutorialOverlay } = await import('../src/tutorial.js'));
    utils = await import('../src/utils.js');
    ({ gameState } = await import('../src/gameState.js'));
    ({
      hasTutorialCompleted,
      markTutorialCompleted,
      resetTutorialStatus,
      TUTORIAL_COMPLETED_KEY
    } = await import('../src/storage.js'));
    resetTutorialStatus();
    hideTutorialOverlay();
  });

  afterEach(() => {
    hideTutorialOverlay();
    jest.restoreAllMocks();
  });

  test('arranges row 2 cols 0-2 as piano, violin, piano and performs interactive swap on step 0', () => {
    const announceSpy = jest.spyOn(utils, 'announce').mockImplementation(() => {});
    const onComplete = jest.fn();

    showTutorial(onComplete);

    const c0 = document.querySelector('.cell[data-row="2"][data-col="0"]');
    const c1 = document.querySelector('.cell[data-row="2"][data-col="1"]');
    const c2 = document.querySelector('.cell[data-row="2"][data-col="2"]');
    expect(c0.textContent).toBe('🎹');
    expect(c1.textContent).toBe('🎻');
    expect(c2.textContent).toBe('🎹');
    expect(announceSpy).toHaveBeenCalledWith('Swap two adjacent tiles to make a match');

    const actionBtn = document.querySelector('.tutorial-step-action');
    expect(actionBtn).not.toBeNull();
    actionBtn.click();

    // Swapped (2,1) and (2,2), creating 3 pianos in col 1 and advancing to step 1
    expect(c1.textContent).toBe('🎹');
    expect(c2.textContent).toBe('🎻');
    expect(c1.classList.contains('cell-piano')).toBe(true);
    expect(c1.classList.contains('cell-violin')).toBe(false);
    expect(c2.classList.contains('cell-violin')).toBe(true);
    expect(c2.classList.contains('cell-piano')).toBe(false);
    expect(document.querySelector('#tutorial-step-1')).not.toBeNull();
    expect(announceSpy).toHaveBeenCalledWith('Check the objectives above the board');
    expect(onComplete).not.toHaveBeenCalled();
  });

  test('keeps background board cells out of tab order, traps Tab inside modal, and restores focus on close', () => {
    document.body.insertAdjacentHTML('afterbegin', '<button id="triggerBtn">Open</button>');
    const trigger = document.getElementById('triggerBtn');
    trigger.focus();
    expect(document.activeElement).toBe(trigger);

    showTutorial(jest.fn());

    // All 49 tutorial cells stay out of keyboard Tab order while the modal is open
    const cells = Array.from(document.querySelectorAll('#gameBoard .cell'));
    expect(cells).toHaveLength(49);
    expect(cells.every((cell) => cell.tabIndex === -1)).toBe(true);
    expect(document.getElementById('gameBoard').getAttribute('aria-hidden')).toBe('true');

    // Focus moves into the dialog on entry
    const overlay = document.querySelector('.tutorial-overlay');
    const actionBtn = overlay.querySelector('.tutorial-step-action');
    const skipBtn = overlay.querySelector('.tutorial-step-skip');
    const closeBtn = overlay.querySelector('.tutorial-close');
    expect(document.activeElement).toBe(actionBtn);

    // Tab cycles strictly within the dialog controls and wraps around
    overlay.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(document.activeElement).toBe(skipBtn);
    overlay.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(document.activeElement).toBe(closeBtn);
    overlay.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(document.activeElement).toBe(actionBtn);

    // Shift+Tab wraps backward to the last control
    overlay.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }));
    expect(document.activeElement).toBe(closeBtn);

    // Closing restores background aria-hidden and returns focus to trigger
    overlay.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.getElementById('gameBoard').getAttribute('aria-hidden')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  test('keeps the live region available to screen readers while the rest of the page is hidden', () => {
    document.body.insertAdjacentHTML('afterbegin', '<header id="pageHeader"></header>');
    const announcer = document.getElementById('sr-announcer');

    showTutorial(jest.fn());

    const overlay = document.querySelector('.tutorial-overlay');
    const expectOnlyAnnouncerAvailable = () => {
      expect(announcer.hasAttribute('aria-hidden')).toBe(false);
      expect(announcer.inert).not.toBe(true);

      const background = Array.from(document.body.children).filter(
        (el) => !el.classList.contains('tutorial-overlay') && el !== announcer
      );
      expect(background.map((el) => el.id)).toEqual(['pageHeader', 'gameBoard']);
      background.forEach((el) => {
        expect(el.getAttribute('aria-hidden')).toBe('true');
        expect(el.inert).toBe(true);
      });
    };
    expectOnlyAnnouncerAvailable();

    // Still true after moving to the next step
    overlay.querySelector('.tutorial-step-skip').click();
    expect(document.querySelector('#tutorial-step-1')).not.toBeNull();
    expectOnlyAnnouncerAvailable();
  });

  test('adapts moves/timer copy and highlights to the active timer mode', () => {
    document.body.innerHTML =
      '<div id="gameBoard"></div>' +
      '<div id="movesDisplay"></div>' +
      '<div id="timerDisplay"></div>' +
      '<div id="sr-announcer"></div>';

    // Extra time mode: 150 seconds, both moves and timer highlighted
    showTutorial(jest.fn(), { force: true, timerMode: 'extra' });
    document.querySelector('.tutorial-step-skip').click();
    document.querySelector('.tutorial-step-skip').click();
    expect(document.querySelector('#tutorial-step-desc-2').textContent).toContain('150 seconds');
    expect(document.getElementById('movesDisplay').classList.contains('tutorial-highlight')).toBe(true);
    expect(document.getElementById('timerDisplay').classList.contains('tutorial-highlight')).toBe(true);
    hideTutorialOverlay();

    // Timer off mode: no countdown seconds in copy, timer element not highlighted
    showTutorial(jest.fn(), { force: true, timerMode: 'off' });
    document.querySelector('.tutorial-step-skip').click();
    document.querySelector('.tutorial-step-skip').click();
    const descOff = document.querySelector('#tutorial-step-desc-2').textContent;
    expect(descOff).toContain('timer is turned off');
    expect(descOff).not.toContain('75 seconds');
    expect(document.getElementById('movesDisplay').classList.contains('tutorial-highlight')).toBe(true);
    expect(document.getElementById('timerDisplay').classList.contains('tutorial-highlight')).toBe(false);
  });

  test('Escape closes overlay, persists completion, and invokes onComplete', () => {
    const onComplete = jest.fn();
    showTutorial(onComplete);
    const overlay = document.querySelector('.tutorial-overlay');
    expect(overlay).not.toBeNull();

    overlay.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(document.querySelector('.tutorial-overlay')).toBeNull();
    expect(hasTutorialCompleted()).toBe(true);
    expect(localStorage.getItem(TUTORIAL_COMPLETED_KEY)).toBe('true');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  test('Skip advances through every step and completes exactly once', () => {
    const onComplete = jest.fn();
    showTutorial(onComplete);

    for (let step = 0; step < 4; step++) {
      document.querySelector('.tutorial-step-skip').click();
    }

    expect(document.querySelector('.tutorial-overlay')).toBeNull();
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(hasTutorialCompleted()).toBe(true);
  });

  test('activating a tutorial cell after closing does not reopen the overlay', () => {
    const onComplete = jest.fn();
    showTutorial(onComplete);
    const overlay = document.querySelector('.tutorial-overlay');
    overlay.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    const cell = document.querySelector('.cell[data-row="2"][data-col="1"]');
    cell.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(document.querySelector('.tutorial-overlay')).toBeNull();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  test('skips immediately when already completed', () => {
    markTutorialCompleted();
    const onComplete = jest.fn();
    showTutorial(onComplete);
    expect(document.querySelector('.tutorial-overlay')).toBeNull();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  test('reset clears the visit flag when storage is blocked', () => {
    const blocked = () => { throw new Error('storage blocked'); };
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked);

    markTutorialCompleted();
    expect(hasTutorialCompleted()).toBe(true);
    resetTutorialStatus();
    expect(hasTutorialCompleted()).toBe(false);
  });

  // Opens the tutorial and returns its buttons, plus a function that presses a key on whatever has the focus.
  function openTutorial(onComplete, options) {
    showTutorial(onComplete, options);
    const overlay = document.querySelector('.tutorial-overlay');
    return {
      overlay,
      action: overlay.querySelector('.tutorial-step-action'),
      skip: overlay.querySelector('.tutorial-step-skip'),
      close: overlay.querySelector('.tutorial-close'),
      press: (key, init = {}) => document.activeElement.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
      ),
    };
  }

  // Skips to the given step (0 is the first) and returns what it says.
  function readStep(index) {
    while (!document.querySelector(`#tutorial-step-desc-${index}`)) {
      document.querySelector('.tutorial-step-skip').click();
    }
    return document.querySelector(`#tutorial-step-desc-${index}`).textContent;
  }

  test('Right arrow goes from the action button to Skip, then ×, then back round', () => {
    const { overlay, action, skip, close, press } = openTutorial(jest.fn());
    expect(document.activeElement).toBe(action);

    press('ArrowRight');
    expect(document.activeElement).toBe(skip);
    press('ArrowRight');
    expect(document.activeElement).toBe(close);
    press('ArrowRight');
    expect(document.activeElement).toBe(action);

    // From the dialog itself it goes to the first button.
    overlay.focus();
    press('ArrowRight');
    expect(document.activeElement).toBe(action);
  });

  test('Left arrow goes the other way and wraps from the action button to ×', () => {
    const { action, skip, close, press } = openTutorial(jest.fn());

    press('ArrowLeft');
    expect(document.activeElement).toBe(close);
    press('ArrowLeft');
    expect(document.activeElement).toBe(skip);
    press('ArrowLeft');
    expect(document.activeElement).toBe(action);
  });

  test('Shift+Tab goes back one button, Tab from the dialog goes to the first, other keys do nothing', () => {
    const { overlay, action, skip, close, press } = openTutorial(jest.fn());

    close.focus();
    press('Tab', { shiftKey: true });
    expect(document.activeElement).toBe(skip);

    overlay.focus();
    press('Tab');
    expect(document.activeElement).toBe(action);

    press('a');
    expect(document.activeElement).toBe(action);
    expect(document.querySelector('.tutorial-overlay')).toBe(overlay);
  });

  test('keeps the focus in the dialog when it has no buttons', () => {
    const { overlay, action, skip, close, press } = openTutorial(jest.fn());
    const onError = jest.fn((event) => event.preventDefault());
    window.addEventListener('error', onError);

    [action, skip, close].forEach((button) => button.remove());
    overlay.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(document.activeElement).toBe(overlay);
    press('ArrowRight');
    press('ArrowLeft');
    expect(document.activeElement).toBe(overlay);

    window.removeEventListener('error', onError);
    expect(onError).not.toHaveBeenCalled();
  });

  test('× removes the tutorial, puts the focus back and calls onComplete once', () => {
    document.body.insertAdjacentHTML('afterbegin', '<button id="opener">Open</button>');
    const opener = document.getElementById('opener');
    opener.focus();
    const onComplete = jest.fn();
    const { close } = openTutorial(onComplete);
    expect(document.activeElement).not.toBe(opener);

    close.click();

    expect(document.querySelector('.tutorial-overlay')).toBeNull();
    expect(document.getElementById('gameBoard').hasAttribute('aria-hidden')).toBe(false);
    expect(document.activeElement).toBe(opener);
    expect(hasTutorialCompleted()).toBe(true);
    expect(onComplete).toHaveBeenCalledTimes(1);

    // A second click must not start the level again.
    close.click();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  test('× works without an onComplete callback', () => {
    openTutorial().close.click();
    expect(document.querySelector('.tutorial-overlay')).toBeNull();
    expect(hasTutorialCompleted()).toBe(true);

    // Already completed: it stays closed.
    showTutorial();
    expect(document.querySelector('.tutorial-overlay')).toBeNull();
  });

  test('still opens and moves on when the page has no game board', async () => {
    document.getElementById('gameBoard').remove();
    jest.resetModules();
    ({ showTutorial, hideTutorialOverlay } = await import('../src/tutorial.js'));

    openTutorial(jest.fn()).action.click();
    expect(document.querySelector('#tutorial-step-desc-1')).not.toBeNull();
  });

  test('puts back an aria-hidden value the page already had', () => {
    document.body.insertAdjacentHTML('afterbegin', '<div id="panel" aria-hidden="false"></div>');
    const panel = document.getElementById('panel');

    const { close } = openTutorial(jest.fn());
    expect(panel.getAttribute('aria-hidden')).toBe('true');

    close.click();
    expect(panel.getAttribute('aria-hidden')).toBe('false');
  });

  test.each([
    ['the saved setting', 'extra', '150 seconds'],
    ['Normal when the saved one is unknown too', 'unknown', '75 seconds'],
    ['Normal when nothing is saved', '', '75 seconds'],
  ])('with an unknown timer setting it uses %s', (_name, saved, expected) => {
    gameState.timerMode = saved;
    showTutorial(jest.fn(), { timerMode: 'unknown' });
    expect(readStep(2)).toContain(expected);
  });

  test('describes the goals, moves and time of the level it is given', () => {
    showTutorial(jest.fn(), {
      levelConfig: {
        moves: 10,
        timer: 40,
        objectives: [{ label: 'violin', count: 1 }, { label: 'piano', count: 2 }],
      },
    });
    expect(readStep(1)).toContain('1 violin and 2 pianos');
    expect(readStep(2)).toContain('10 moves');
    expect(readStep(2)).toContain('40 seconds');
  });

  test.each([
    ['no settings', {}],
    ['an empty list of goals', { objectives: [] }],
  ])('uses the usual goals, moves and time for a level with %s', (_name, levelConfig) => {
    showTutorial(jest.fn(), { levelConfig });
    expect(readStep(1)).toContain('5 violins and 5 pianos');
    expect(readStep(2)).toContain('15 moves');
    expect(readStep(2)).toContain('75 seconds');
  });
});
