// loadCheck.test.js - Tests for the message shown when the game doesn't start, src/loadCheck.js

import fs from 'fs';
import path from 'path';

const SRC = 'https://example.github.io/Musical-Match-Saga/src/';

describe('loadCheck.js', () => {
  let listeners;
  const isShown = () => !document.getElementById('loadError').classList.contains('hidden');

  function fire(target, event) {
    target.dispatchEvent(event);
    target.remove?.();
  }

  // An element that failed to load, for example <script src="...">.
  function failToLoad(tag, attributes) {
    const element = Object.assign(document.createElement(tag), attributes);
    document.body.appendChild(element);
    fire(element, new Event('error'));
  }

  beforeEach(() => {
    jest.useFakeTimers();
    const html = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');
    document.body.innerHTML = html.match(/<p id="loadError"[\s\S]*?<\/p>/)[0];

    listeners = [];
    const realAdd = window.addEventListener.bind(window);
    jest.spyOn(window, 'addEventListener').mockImplementation((...args) => {
      listeners.push(args);
      realAdd(...args);
    });
    Object.defineProperty(document, 'currentScript', { configurable: true, value: { src: `${SRC}loadCheck.js` } });
    jest.isolateModules(() => { require('../src/loadCheck.js'); });
  });

  afterEach(() => {
    listeners.forEach((args) => window.removeEventListener(...args));
    delete document.currentScript;
    delete document.documentElement.dataset.gameReady;
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  test('shows the message when a script of the game fails to load', () => {
    expect(isShown()).toBe(false);
    failToLoad('script', { src: `${SRC}script.js`, type: 'module' });
    expect(isShown()).toBe(true);
  });

  test('shows the message when a script of the game throws while starting', () => {
    fire(window, new ErrorEvent('error', { filename: `${SRC}board.js` }));
    expect(isShown()).toBe(true);
  });

  test('ignores pictures, browser extensions and other pages\' scripts', () => {
    failToLoad('img', { src: `${SRC}picture.png` });
    failToLoad('script', { src: 'chrome-extension://abc/content.js' });
    failToLoad('script', { src: 'https://example.github.io/other/src/script.js' });
    fire(window, new ErrorEvent('error', { filename: 'chrome-extension://abc/content.js' }));
    fire(window, new ErrorEvent('error', { message: 'Script error.' }));
    expect(isShown()).toBe(false);
  });

  test('shows the message when the game is not ready 5 seconds after the page has loaded', () => {
    fire(window, new Event('load'));
    jest.advanceTimersByTime(4999);
    expect(isShown()).toBe(false);
    jest.advanceTimersByTime(1);
    expect(isShown()).toBe(true);
  });

  test('stays hidden once the game is ready, even after a later error', () => {
    fire(window, new Event('load'));
    document.documentElement.dataset.gameReady = 'true';
    jest.advanceTimersByTime(60000);
    fire(window, new ErrorEvent('error', { filename: `${SRC}board.js` }));
    expect(isShown()).toBe(false);
  });
});
