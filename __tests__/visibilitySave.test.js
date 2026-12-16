// visibilitySave.test.js - Integration tests for saving and restoring the timer
// across visibilitychange and pagehide events without mocking gameController or storage.

import { readFileSync } from 'node:fs';
import path from 'node:path';

const HTML_BODY = readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8')
  .split('<body>')[1]
  .split('</body>')[0];

describe('saving timer on page hide or close', () => {
  let docListeners = [];
  let winListeners = [];
  let stopTimerRef = null;
  let gameStateRef = null;

  function clearPageListeners() {
    if (stopTimerRef && gameStateRef) {
      stopTimerRef(gameStateRef);
    }
    docListeners.forEach(([type, fn, opts]) => document.removeEventListener(type, fn, opts));
    winListeners.forEach(([type, fn, opts]) => window.removeEventListener(type, fn, opts));
    docListeners = [];
    winListeners = [];
  }

  function setDocumentHidden(hidden) {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => hidden,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  }

  function bootApp() {
    clearPageListeners();
    jest.resetModules();
    document.body.innerHTML = HTML_BODY;
    require('../src/script.js');
    gameStateRef = require('../src/gameState.js').gameState;
    stopTimerRef = require('../src/timer.js').stopTimer;
    document.dispatchEvent(new Event('DOMContentLoaded'));
    return {
      gameState: gameStateRef,
      storage: require('../src/storage.js'),
    };
  }

  beforeEach(() => {
    jest.useFakeTimers();
    localStorage.clear();

    const origDocAdd = document.addEventListener.bind(document);
    const origWinAdd = window.addEventListener.bind(window);
    jest.spyOn(document, 'addEventListener').mockImplementation((type, fn, opts) => {
      docListeners.push([type, fn, opts]);
      return origDocAdd(type, fn, opts);
    });
    jest.spyOn(window, 'addEventListener').mockImplementation((type, fn, opts) => {
      winListeners.push([type, fn, opts]);
      return origWinAdd(type, fn, opts);
    });
  });

  afterEach(() => {
    clearPageListeners();
    delete document.hidden;
    jest.restoreAllMocks();
    jest.clearAllTimers();
    jest.useRealTimers();
    localStorage.clear();
    document.body.innerHTML = '';
  });

  test('firing visibilitychange with document.hidden true saves the current timer and Continue restores it', () => {
    const firstBoot = bootApp();
    firstBoot.storage.markTutorialCompleted();

    document.getElementById('playBtn').click();
    const startingTimer = firstBoot.gameState.timer;
    expect(startingTimer).toBeGreaterThan(20);

    jest.advanceTimersByTime(20000);
    const expectedTimer = startingTimer - 20;
    expect(firstBoot.gameState.timer).toBe(expectedTimer);

    setDocumentHidden(true);

    const savedAfterHide = firstBoot.storage.loadGameProgress();
    expect(savedAfterHide).not.toBeNull();
    expect(savedAfterHide.timer).toBe(expectedTimer);

    // Timer remains paused while hidden, keeping the saved value accurate.
    jest.advanceTimersByTime(10000);
    expect(firstBoot.gameState.timer).toBe(expectedTimer);

    // Simulate a page reload and Continue.
    setDocumentHidden(false);
    const secondBoot = bootApp();
    document.getElementById('continueBtn').click();

    expect(secondBoot.gameState.timer).toBe(expectedTimer);
    expect(document.getElementById('timerDisplay').textContent).toBe(`Time: ${expectedTimer}s`);
  });

  test('firing pagehide mid-level saves the current timer and Continue restores it', () => {
    const firstBoot = bootApp();
    firstBoot.storage.markTutorialCompleted();

    document.getElementById('playBtn').click();
    const startingTimer = firstBoot.gameState.timer;

    jest.advanceTimersByTime(20000);
    const expectedTimer = startingTimer - 20;
    expect(firstBoot.gameState.timer).toBe(expectedTimer);

    window.dispatchEvent(new Event('pagehide'));

    const savedAfterUnload = firstBoot.storage.loadGameProgress();
    expect(savedAfterUnload).not.toBeNull();
    expect(savedAfterUnload.timer).toBe(expectedTimer);

    const secondBoot = bootApp();
    document.getElementById('continueBtn').click();

    expect(secondBoot.gameState.timer).toBe(expectedTimer);
    expect(document.getElementById('timerDisplay').textContent).toBe(`Time: ${expectedTimer}s`);
  });

  test('hiding or closing during a resolving move saves the timer without replacing the last completed board', () => {
    const app = bootApp();
    app.storage.markTutorialCompleted();

    document.getElementById('playBtn').click();
    require('../src/gameController.js').autoSaveProgress();
    const savedBeforeResolve = app.storage.loadGameProgress();
    expect(savedBeforeResolve).not.toBeNull();
    expect(savedBeforeResolve.boardState.length).toBeGreaterThan(0);

    const startingTimer = app.gameState.timer;
    jest.advanceTimersByTime(5000);
    const expectedTimer = startingTimer - 5;
    expect(app.gameState.timer).toBe(expectedTimer);

    app.gameState.isResolving = true;
    setDocumentHidden(true);

    const savedOnVisibilityChange = app.storage.loadGameProgress();
    expect(savedOnVisibilityChange.timer).toBe(expectedTimer);
    expect(savedOnVisibilityChange.boardState).toEqual(savedBeforeResolve.boardState);
    expect(savedOnVisibilityChange.movesLeft).toBe(savedBeforeResolve.movesLeft);
    expect(savedOnVisibilityChange.score).toBe(savedBeforeResolve.score);

    setDocumentHidden(false);
    window.dispatchEvent(new Event('pagehide'));

    const savedOnPageHide = app.storage.loadGameProgress();
    expect(savedOnPageHide.timer).toBe(expectedTimer);
    expect(savedOnPageHide.boardState).toEqual(savedBeforeResolve.boardState);
    expect(savedOnPageHide.movesLeft).toBe(savedBeforeResolve.movesLeft);
    expect(savedOnPageHide.score).toBe(savedBeforeResolve.score);
  });

  test('hiding or closing during the tutorial or on the home screen does not overwrite an existing save', () => {
    const app = bootApp();
    app.storage.markTutorialCompleted();
    app.storage.saveLevelStart(2, 4, 500, 'normal');
    const originalSave = app.storage.loadGameProgress();

    // Home screen hide/close leaves the saved game untouched.
    setDocumentHidden(true);
    window.dispatchEvent(new Event('pagehide'));
    expect(app.storage.loadGameProgress()).toEqual(originalSave);

    // Replaying the tutorial and hiding/closing also leaves the saved game untouched.
    setDocumentHidden(false);
    document.getElementById('howToPlayBtn').click();
    document.getElementById('playTutorialLink').click();
    expect(document.querySelector('.tutorial-overlay')).not.toBeNull();

    setDocumentHidden(true);
    window.dispatchEvent(new Event('pagehide'));
    expect(app.storage.loadGameProgress()).toEqual(originalSave);
  });
});
