import { readFileSync } from 'node:fs';

jest.mock('../src/storage.js', () => ({
  getHighScore: jest.fn(() => 0),
  saveHighScore: jest.fn(),
  getHighestLevel: jest.fn(() => 0),
  saveHighestLevel: jest.fn(),
  loadGameProgress: jest.fn(() => null),
  clearGameProgress: jest.fn(),
  saveGameProgress: jest.fn(),
  saveLevelStart: jest.fn(() => true),
  saveTimerMode: jest.fn(() => true),
  getLeaderboard: jest.fn(() => []),
  canSave: jest.fn(() => true),
  hasTutorialCompleted: jest.fn(() => true),
  markTutorialCompleted: jest.fn(),
  resetTutorialStatus: jest.fn(),
  isValidSaveExceptBoard: jest.fn(() => true),
  isValidBoardState: jest.fn(() => true),
}));

describe('screen transitions', () => {
  let controller;
  let gameState;
  let originalMatchMedia;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.resetModules();
    localStorage.clear();
    document.body.innerHTML = readFileSync('index.html', 'utf8').split('<body>')[1].split('</body>')[0];
    originalMatchMedia = window.matchMedia;
    window.matchMedia = jest.fn(() => ({ matches: false }));
    controller = require('../src/gameController.js');
    ({ gameState } = require('../src/gameState.js'));
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
    window.matchMedia = originalMatchMedia;
    document.body.innerHTML = '';
  });

  function finishAnimation(element) {
    const event = new Event('animationend', { bubbles: true });
    Object.defineProperty(event, 'animationName', { value: 'levelScreenFade' });
    element.dispatchEvent(event);
  }

  test('starting a game focuses the heading immediately and waits before accepting moves or starting the timer', () => {
    controller.startGame();
    const screen = document.getElementById('game-board-container');
    expect(screen.classList.contains('game-entering')).toBe(true);
    expect(document.activeElement).toBe(document.getElementById('levelDisplay'));
    expect(gameState.timerInterval).toBeNull();
    const time = gameState.timer;
    document.querySelector('.cell').click();
    expect(gameState.selectedCell).toBeNull();

    jest.advanceTimersByTime(200);
    expect(gameState.timer).toBe(time);
    finishAnimation(screen);
    expect(gameState.isTransitioning).toBe(false);
    expect(screen.classList.contains('game-entering')).toBe(false);
    jest.advanceTimersByTime(1000);
    expect(gameState.timer).toBe(time - 1);
  });

  test('next level reveals its heading and starts its timer after the board transition', () => {
    controller.startGame();
    finishAnimation(document.getElementById('game-board-container'));
    controller.nextLevel();
    const board = document.getElementById('gameBoard');
    expect(document.getElementById('levelDisplay').textContent).toBe('Level 2 of 20');
    expect(document.activeElement).toBe(document.getElementById('levelDisplay'));
    expect(board.classList.contains('level-entering')).toBe(true);
    expect(gameState.timerInterval).toBeNull();
    controller.nextLevel();
    expect(gameState.level).toBe(2);
    finishAnimation(board);
    expect(gameState.timerInterval).not.toBeNull();
  });

  test('returning home cancels the pending countdown', () => {
    controller.startGame();
    controller.goHome();
    jest.advanceTimersByTime(2000);
    expect(gameState.isTransitioning).toBe(false);
    expect(gameState.timerActive).toBe(false);
    expect(gameState.timerInterval).toBeNull();
  });

  test('reduced motion skips transitions and starts the countdown immediately', () => {
    window.matchMedia.mockReturnValue({ matches: true });
    controller.startGame();
    expect(gameState.isTransitioning).toBe(false);
    expect(gameState.timerInterval).not.toBeNull();
    expect(document.getElementById('game-board-container').classList.contains('game-entering')).toBe(false);
  });

  test('no-timer mode still ignores input during the transition', () => {
    controller.setTimerMode('off');
    controller.startGame();
    const cell = document.querySelector('.cell');
    cell.click();
    expect(gameState.selectedCell).toBeNull();
    finishAnimation(document.getElementById('game-board-container'));
    cell.click();
    expect(gameState.selectedCell).toBe(cell);
    expect(gameState.timerInterval).toBeNull();
  });

  test('fallback releases the input lock if animationend is missing', () => {
    controller.startGame();
    jest.advanceTimersByTime(350);
    expect(gameState.isTransitioning).toBe(false);
    expect(gameState.timerInterval).not.toBeNull();
  });
});
