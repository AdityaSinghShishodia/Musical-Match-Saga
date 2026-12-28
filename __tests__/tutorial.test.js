/**
 * @jest-environment jsdom
 */
import fs from 'fs';
import path from 'path';
import { MATCH_CLEAR_DURATION_MS } from '../src/constants.js';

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
    const initialScore = gameState.score;
    jest.useFakeTimers();

    try {
      showTutorial(onComplete);

      const c0 = document.querySelector('.cell[data-row="2"][data-col="0"]');
      const c1 = document.querySelector('.cell[data-row="2"][data-col="1"]');
      const c2 = document.querySelector('.cell[data-row="2"][data-col="2"]');
      const c1Row1 = document.querySelector('.cell[data-row="1"][data-col="1"]');
      const c1Row3 = document.querySelector('.cell[data-row="3"][data-col="1"]');
      expect(c0.textContent).toBe('🎹');
      expect(c1.textContent).toBe('🎻');
      expect(c2.textContent).toBe('🎹');
      expect(announceSpy).toHaveBeenCalledWith('Swap two adjacent tiles to make a match');

      const actionBtn = document.querySelector('.tutorial-step-action');
      expect(actionBtn).not.toBeNull();
      actionBtn.click();

      // Swapped (2,1) and (2,2), marking the 3 pianos in col 1 before clearing
      expect(c1.textContent).toBe('🎹');
      expect(c2.textContent).toBe('🎻');
      expect(c1.classList.contains('cell-piano')).toBe(true);
      expect(c1.classList.contains('cell-violin')).toBe(false);
      expect(c2.classList.contains('cell-violin')).toBe(true);
      expect(c2.classList.contains('cell-piano')).toBe(false);
      [c1Row1, c1, c1Row3].forEach((cell) => {
        expect(cell.classList.contains('matched')).toBe(true);
      });
      expect(c0.classList.contains('matched')).toBe(false);
      expect(c2.classList.contains('matched')).toBe(false);
      expect(document.querySelector('#tutorial-step-1')).toBeNull();
      expect(announceSpy).not.toHaveBeenCalledWith('Check the objectives above the board');

      jest.advanceTimersByTime(MATCH_CLEAR_DURATION_MS);

      [c1Row1, c1, c1Row3].forEach((cell) => {
        expect(cell.classList.contains('matched')).toBe(false);
        expect(cell.classList.contains('cell-piano')).toBe(false);
        expect(cell.textContent).toBe('');
        expect(cell.dataset.symbol).toBe('');
        expect(cell.getAttribute('aria-label')).toContain('Empty');
      });
      expect(c0.textContent).toBe('🎹');
      expect(c2.textContent).toBe('🎻');
      expect(gameState.score).toBe(initialScore);
      expect(document.querySelector('#tutorial-step-1')).not.toBeNull();
      expect(announceSpy).toHaveBeenCalledWith('Check the objectives above the board');
      expect(onComplete).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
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
    expect(document.querySelector('#tutorial-step-desc-2').textContent).toContain('2:30');
    expect(document.getElementById('movesDisplay').classList.contains('tutorial-highlight')).toBe(true);
    expect(document.getElementById('timerDisplay').classList.contains('tutorial-highlight')).toBe(true);
    hideTutorialOverlay();

    // Timer off mode: no countdown seconds in copy, timer element not highlighted
    showTutorial(jest.fn(), { force: true, timerMode: 'off' });
    document.querySelector('.tutorial-step-skip').click();
    document.querySelector('.tutorial-step-skip').click();
    const descOff = document.querySelector('#tutorial-step-desc-2').textContent;
    expect(descOff).toContain('timer is turned off');
    expect(descOff).not.toContain('1:15');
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
    ['the saved setting', 'extra', '2:30'],
    ['Normal when the saved one is unknown too', 'unknown', '1:15'],
    ['Normal when nothing is saved', '', '1:15'],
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
    expect(readStep(2)).toContain('0:40');
  });

  test.each([
    ['no settings', {}],
    ['an empty list of goals', { objectives: [] }],
  ])('uses the usual goals, moves and time for a level with %s', (_name, levelConfig) => {
    showTutorial(jest.fn(), { levelConfig });
    expect(readStep(1)).toContain('5 violins and 5 pianos');
    expect(readStep(2)).toContain('15 moves');
    expect(readStep(2)).toContain('1:15');
  });

  test('clears the three matched pianos immediately with reduced motion', () => {
    const announceSpy = jest.spyOn(utils, 'announce').mockImplementation(() => {});
    const originalMatchMedia = window.matchMedia;
    const initialScore = gameState.score;
    window.matchMedia = jest.fn(() => ({ matches: true }));
    jest.useFakeTimers();

    try {
      const { action } = openTutorial(jest.fn());
      action.click();

      expect(jest.getTimerCount()).toBe(0);
      [
        document.querySelector('.cell[data-row="1"][data-col="1"]'),
        document.querySelector('.cell[data-row="2"][data-col="1"]'),
        document.querySelector('.cell[data-row="3"][data-col="1"]'),
      ].forEach((cell) => {
        expect(cell.classList.contains('matched')).toBe(false);
        expect(cell.classList.contains('cell-piano')).toBe(false);
        expect(cell.textContent).toBe('');
        expect(cell.dataset.symbol).toBe('');
      });
      expect(document.querySelector('.cell[data-row="2"][data-col="0"]').textContent).toBe('🎹');
      expect(document.querySelector('.cell[data-row="2"][data-col="2"]').textContent).toBe('🎻');
      expect(gameState.score).toBe(initialScore);
      expect(document.querySelector('#tutorial-step-1')).not.toBeNull();
      expect(announceSpy).toHaveBeenCalledWith('Check the objectives above the board');
    } finally {
      jest.useRealTimers();
      if (originalMatchMedia === undefined) {
        delete window.matchMedia;
      } else {
        window.matchMedia = originalMatchMedia;
      }
    }
  });

  test.each([
    ['×', ({ close }) => close.click(), false],
    ['Escape', ({ press }) => press('Escape'), false],
    ['Skip', ({ skip }) => skip.click(), true],
  ])('clears the pending timer and matched class when %s is used mid-clear', (_label, trigger, advances) => {
    const announceSpy = jest.spyOn(utils, 'announce').mockImplementation(() => {});
    const onComplete = jest.fn();
    jest.useFakeTimers();

    try {
      const controls = openTutorial(onComplete);
      const matchedCells = [
        document.querySelector('.cell[data-row="1"][data-col="1"]'),
        document.querySelector('.cell[data-row="2"][data-col="1"]'),
        document.querySelector('.cell[data-row="3"][data-col="1"]'),
      ];

      controls.action.click();
      matchedCells.forEach((cell) => expect(cell.classList.contains('matched')).toBe(true));
      expect(jest.getTimerCount()).toBe(1);
      announceSpy.mockClear();

      trigger(controls);

      expect(jest.getTimerCount()).toBe(0);
      matchedCells.forEach((cell) => expect(cell.classList.contains('matched')).toBe(false));
      if (advances) {
        expect(document.querySelector('#tutorial-step-1')).not.toBeNull();
        expect(announceSpy).toHaveBeenCalledTimes(1);
        expect(announceSpy).toHaveBeenCalledWith('Check the objectives above the board');
        expect(onComplete).not.toHaveBeenCalled();
      } else {
        expect(document.querySelector('.tutorial-overlay')).toBeNull();
        expect(announceSpy).not.toHaveBeenCalled();
        expect(onComplete).toHaveBeenCalledTimes(1);
      }

      jest.advanceTimersByTime(MATCH_CLEAR_DURATION_MS * 2);

      expect(jest.getTimerCount()).toBe(0);
      matchedCells.forEach((cell) => {
        expect(cell.classList.contains('matched')).toBe(false);
        expect(cell.textContent).toBe('🎹');
      });
      if (advances) {
        expect(document.querySelector('#tutorial-step-1')).not.toBeNull();
        expect(document.querySelector('#tutorial-step-2')).toBeNull();
        expect(announceSpy).toHaveBeenCalledTimes(1);
        expect(onComplete).not.toHaveBeenCalled();
      } else {
        expect(document.querySelector('.tutorial-overlay')).toBeNull();
        expect(announceSpy).not.toHaveBeenCalled();
        expect(onComplete).toHaveBeenCalledTimes(1);
      }
    } finally {
      jest.useRealTimers();
    }
  });

  test('ignores a second click on Swap Highlighted Tiles while the clear is running', () => {
    const announceSpy = jest.spyOn(utils, 'announce').mockImplementation(() => {});
    jest.useFakeTimers();

    try {
      const { action } = openTutorial(jest.fn());
      const matchedCells = [
        document.querySelector('.cell[data-row="1"][data-col="1"]'),
        document.querySelector('.cell[data-row="2"][data-col="1"]'),
        document.querySelector('.cell[data-row="3"][data-col="1"]'),
      ];

      action.click();
      announceSpy.mockClear();
      action.click();

      expect(jest.getTimerCount()).toBe(1);
      expect(document.querySelector('.cell[data-row="2"][data-col="1"]').textContent).toBe('🎹');
      expect(document.querySelector('.cell[data-row="2"][data-col="2"]').textContent).toBe('🎻');
      matchedCells.forEach((cell) => expect(cell.classList.contains('matched')).toBe(true));
      expect(document.querySelector('#tutorial-step-0')).not.toBeNull();

      jest.advanceTimersByTime(MATCH_CLEAR_DURATION_MS);

      expect(jest.getTimerCount()).toBe(0);
      matchedCells.forEach((cell) => {
        expect(cell.classList.contains('matched')).toBe(false);
        expect(cell.textContent).toBe('');
      });
      expect(document.querySelector('#tutorial-step-1')).not.toBeNull();
      expect(announceSpy).toHaveBeenCalledTimes(1);
      expect(announceSpy).toHaveBeenCalledWith('Check the objectives above the board');
    } finally {
      jest.useRealTimers();
    }
  });

  test('keeps arrow keys working during the clear without leaving timers or classes behind', () => {
    const announceSpy = jest.spyOn(utils, 'announce').mockImplementation(() => {});
    jest.useFakeTimers();

    try {
      const { action, skip, press } = openTutorial(jest.fn());
      const matchedCells = [
        document.querySelector('.cell[data-row="1"][data-col="1"]'),
        document.querySelector('.cell[data-row="2"][data-col="1"]'),
        document.querySelector('.cell[data-row="3"][data-col="1"]'),
      ];

      action.click();
      expect(jest.getTimerCount()).toBe(1);
      announceSpy.mockClear();

      press('ArrowRight');
      expect(document.activeElement).toBe(skip);
      press('ArrowLeft');
      expect(document.activeElement).toBe(action);
      expect(document.querySelector('#tutorial-step-0')).not.toBeNull();
      expect(jest.getTimerCount()).toBe(1);

      jest.advanceTimersByTime(MATCH_CLEAR_DURATION_MS);

      expect(jest.getTimerCount()).toBe(0);
      matchedCells.forEach((cell) => {
        expect(cell.classList.contains('matched')).toBe(false);
        expect(cell.textContent).toBe('');
      });
      expect(document.querySelector('#tutorial-step-1')).not.toBeNull();
      expect(announceSpy).toHaveBeenCalledTimes(1);
      expect(announceSpy).toHaveBeenCalledWith('Check the objectives above the board');
    } finally {
      jest.useRealTimers();
    }
  });

  test('restores the tutorial tiles when reopened after the swap cleared them', () => {
    jest.spyOn(utils, 'announce').mockImplementation(() => {});
    jest.useFakeTimers();

    try {
      openTutorial(jest.fn(), { force: true }).action.click();
      jest.advanceTimersByTime(MATCH_CLEAR_DURATION_MS);
      expect(document.querySelector('.cell[data-row="1"][data-col="1"]').textContent).toBe('');
      expect(document.querySelector('.cell[data-row="2"][data-col="1"]').textContent).toBe('');
      expect(document.querySelector('.cell[data-row="3"][data-col="1"]').textContent).toBe('');

      document.querySelector('.tutorial-close').click();
      showTutorial(jest.fn(), { force: true });

      expect(document.querySelector('.cell[data-row="1"][data-col="1"]').textContent).toBe('🎹');
      expect(document.querySelector('.cell[data-row="2"][data-col="0"]').textContent).toBe('🎹');
      expect(document.querySelector('.cell[data-row="2"][data-col="1"]').textContent).toBe('🎻');
      expect(document.querySelector('.cell[data-row="2"][data-col="2"]').textContent).toBe('🎹');
      expect(document.querySelector('.cell[data-row="3"][data-col="1"]').textContent).toBe('🎹');
      expect(document.querySelectorAll('.cell.matched')).toHaveLength(0);
    } finally {
      jest.useRealTimers();
    }
  });

  test('puts the Swap Highlighted Tiles hint on step 0 only, not on the moves step in either timer mode', () => {
    showTutorial(jest.fn(), { force: true, timerMode: 'normal' });
    expect(document.querySelector('.tutorial-step-keys').textContent).toBe(
      'Keyboard: Tab to reach Swap Highlighted Tiles, then press Enter or Space to press it, Esc to close'
    );
    readStep(2);
    const normalKeys = document.querySelector('.tutorial-step-keys').textContent;
    expect(normalKeys).toBe('Keyboard: Tab to move between controls, Esc to close');
    expect(normalKeys).not.toContain('Swap Highlighted Tiles');
    hideTutorialOverlay();

    showTutorial(jest.fn(), { force: true, timerMode: 'off' });
    readStep(2);
    const offKeys = document.querySelector('.tutorial-step-keys').textContent;
    expect(offKeys).toBe('Keyboard: Tab to move between controls, Esc to close');
    expect(offKeys).not.toContain('Swap Highlighted Tiles');
  });

  test('mentions the game ending on the Lives step', () => {
    showTutorial(jest.fn());
    expect(readStep(3)).toContain('the game ends');
  });

  test('gives Swap Highlighted Tiles and Skip no aria-label', () => {
    const { action, skip } = openTutorial(jest.fn());
    expect(action.hasAttribute('aria-label')).toBe(false);
    expect(skip.hasAttribute('aria-label')).toBe(false);
  });

  test('adds no style element or inline styles and reuses the shared dialog structure', () => {
    const { overlay, action, skip, close } = openTutorial(jest.fn());
    const card = overlay.querySelector('.tutorial-step');
    const actions = card.querySelector('.modal-actions');

    expect(document.querySelector('style#tutorial-styles')).toBeNull();
    expect(document.querySelectorAll('style')).toHaveLength(0);
    expect(overlay.classList.contains('modal')).toBe(true);
    expect(card.classList.contains('modal-content')).toBe(true);
    expect(card.contains(close)).toBe(true);
    expect(close.classList.contains('close')).toBe(true);
    expect(actions).not.toBeNull();
    expect(actions.contains(action)).toBe(true);
    expect(actions.contains(skip)).toBe(true);
    expect(overlay.querySelector('[style]')).toBeNull();
  });

  test('labels the advance button Skip until the last step, where it says Start playing', () => {
    const onComplete = jest.fn();
    showTutorial(onComplete);

    for (let step = 0; step < 3; step++) {
      const btn = document.querySelector('.tutorial-step-skip');
      expect(btn.textContent).toBe('Skip');
      expect(btn.closest('.modal-actions')).not.toBeNull();
      btn.click();
    }

    const lastBtn = document.querySelector('.tutorial-step-skip');
    expect(document.querySelector('#tutorial-step-3')).not.toBeNull();
    expect(lastBtn.textContent).toBe('Start playing');
    expect(lastBtn.closest('.modal-actions')).not.toBeNull();
    lastBtn.click();

    expect(document.querySelector('.tutorial-overlay')).toBeNull();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  test('sits over the stats only on the step that points at the board', () => {
    const { skip } = openTutorial(jest.fn());
    const overStats = () =>
      document.querySelector('.tutorial-overlay').classList.contains('tutorial-overlay--swap');

    expect(overStats()).toBe(true);
    skip.click();
    expect(document.querySelector('#tutorial-step-1')).not.toBeNull();
    expect(overStats()).toBe(false);
  });

  test('keeps tutorial styles in styles/modals.css without runtime style helpers', () => {
    const source = fs.readFileSync(path.resolve(__dirname, '..', 'src/tutorial.js'), 'utf8');
    const css = fs.readFileSync(path.resolve(__dirname, '..', 'styles/modals.css'), 'utf8');

    expect(source).not.toContain('insertTutorialStyles');
    expect(source).not.toContain('removeTutorialStyles');
    expect(css).toMatch(/\.tutorial-overlay\s*\{[^}]*background-color:\s*transparent/);
    expect(css).toMatch(/\.tutorial-overlay\s*\{[^}]*align-items:\s*flex-end/);
    expect(css).toMatch(/\.tutorial-step\s*\{[^}]*overflow-y:\s*auto/);
    expect(css).toMatch(/@media\s*\(orientation:\s*landscape\)\s*and\s*\(max-height:\s*500px\)[\s\S]*?\.tutorial-overlay\s*\{[^}]*justify-content:\s*flex-end/);
  });
});
