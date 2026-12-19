// gameState.test.js - Unit tests for gameState.js
// Add your tests here
import { gameState, resetGameState, resetZenState, isZenMode, setDraggedCell, setTouchStartCell, setTouchStartX, setTouchStartY, setSelectedCell } from '../src/gameState.js';


describe('gameState', () => {
  beforeEach(() => {
    // Reset gameState before each test
    gameState.mode = 'levels';
    gameState.matchCount = 0;
    gameState.longestCombo = 0;
    gameState.timerMode = 'normal';
    gameState.bestTimerMode = 'normal';
    delete gameState.redLeft;
    delete gameState.blueLeft;
    delete gameState.greenLeft;
    gameState.movesLeft = 0;
    gameState.score = 0;
    gameState.isResolving = false;
    gameState.level = 1;
    gameState.levelComplete = false;
    gameState.timer = 0;
    gameState.timerInterval = null;
    gameState.timerActive = false;
    gameState.lives = 3; // Assuming INITIAL_LIVES is 3
    gameState.objectivesLeft = {};
    setDraggedCell(null);
    setTouchStartCell(null);
    setTouchStartX(null);
    setTouchStartY(null);
  });

  test('initial state is correct', () => {
    expect(gameState.movesLeft).toBe(0);
    expect(gameState.score).toBe(0);
    expect(gameState.isResolving).toBe(false);
    expect(gameState.level).toBe(1);
    expect(gameState.levelComplete).toBe(false);
    expect(gameState.timer).toBe(0);
    expect(gameState.timerInterval).toBeNull();
    expect(gameState.timerActive).toBe(false);
    expect(gameState.lives).toBe(3); // Assuming INITIAL_LIVES is 3
    expect(gameState.draggedCell).toBeNull();
    expect(gameState.touchStartCell).toBeNull();
    expect(gameState.touchStartX).toBeNull();
    expect(gameState.touchStartY).toBeNull();
  });

  test('setDraggedCell updates draggedCell', () => {
    const cell = { id: 'cell1' };
    setDraggedCell(cell);
    expect(gameState.draggedCell).toBe(cell);
  });

  test('setTouchStartCell updates touchStartCell', () => {
    const cell = { id: 'cell2' };
    setTouchStartCell(cell);
    expect(gameState.touchStartCell).toBe(cell);
  });

  test('setTouchStartX updates touchStartX', () => {
    setTouchStartX(42);
    expect(gameState.touchStartX).toBe(42);
  });

  test('setTouchStartY updates touchStartY', () => {
    setTouchStartY(99);
    expect(gameState.touchStartY).toBe(99);
  });
  
  test ('draggedCell can be reset to null', () => {
    const cell = { id: 'cell3' };
    setDraggedCell(cell);
    expect(gameState.draggedCell).toBe(cell);
    setDraggedCell(null);
    expect(gameState.draggedCell).toBeNull();
  });
  
  test('touchStartCell can be reset to null', () => {
    const cell = { id: 'cell4' };
    setTouchStartCell(cell);
    expect(gameState.touchStartCell).toBe(cell);
    setTouchStartCell(null);
    expect(gameState.touchStartCell).toBeNull();
  });

  test('touchStartX can be reset to null', () => {
    setTouchStartX(123);
    expect(gameState.touchStartX).toBe(123);
    setTouchStartX(null);
    expect(gameState.touchStartX).toBeNull();
  });

  test('touchStartY can be reset to null', () => {
    setTouchStartY(456);
    expect(gameState.touchStartY).toBe(456);
    setTouchStartY(null);
    expect(gameState.touchStartY).toBeNull();
  });

  test('resetGameState sets movesLeft and score correctly', () => {
    const config = {
      moves: 20,
      objectives: [{ label: 'red', count: 10 }, { label: 'blue', count: 5 }],
      timer: 60,
    };
    resetGameState(config);
    expect(gameState.movesLeft).toBe(20);
    expect(gameState.score).toBe(0);
    expect(gameState.objectivesLeft.red).toBe(10);
    expect(gameState.objectivesLeft.blue).toBe(5);
    expect(gameState.levelComplete).toBe(false);
    expect(gameState.timer).toBe(60);
    expect(gameState.timerActive).toBe(true);
  });

  test('resetGameState gives each timer mode the right starting time', () => {
    const config = { moves: 20, objectives: [], timer: 60 };
    gameState.timerMode = 'normal';
    resetGameState(config);
    expect(gameState.timer).toBe(60);
    gameState.timerMode = 'extra';
    resetGameState(config);
    expect(gameState.timer).toBe(120);
    gameState.timerMode = 'off';
    resetGameState(config);
    expect(gameState.timer).toBe(0);
    // Still true: it also lets the player move
    expect(gameState.timerActive).toBe(true);
    gameState.timerMode = 'normal';
  });

  test ('resetGameState removes old objective counters', () => {
    gameState.objectivesLeft = { red: 10, blue: 5 };
    const config = {
      moves: 15,
      objectives: [{ label: 'green', count: 8 }],
      timer: 30,
    };
    resetGameState(config);
    expect(gameState.objectivesLeft.red).toBeUndefined();
    expect(gameState.objectivesLeft.blue).toBeUndefined();
    expect(gameState.objectivesLeft.green).toBe(8);
  });

  test ('restetGameState when config.objectives is missing or not an array', () => {
    const config = {
      moves: 10,
      timer: 20,
    };
    resetGameState(config);
    expect(gameState.movesLeft).toBe(10);
    expect(gameState.score).toBe(0);
    expect(gameState.levelComplete).toBe(false);
    expect(gameState.timer).toBe(20);
    expect(gameState.timerActive).toBe(true);
  });

  test('setSelectedCell updates and resets selectedCell', () => {
    const cell = { id: 'cell5' };
    setSelectedCell(cell);
    expect(gameState.selectedCell).toBe(cell);
    setSelectedCell(null);
    expect(gameState.selectedCell).toBeNull();
  });
});

describe('zen mode state', () => {
  beforeEach(() => {
    gameState.mode = 'levels';
    gameState.matchCount = 0;
    gameState.longestCombo = 0;
    gameState.timerMode = 'normal';
    gameState.level = 4;
    gameState.lives = 3;
  });

  test('resetZenState sets zen mode with no timer, moves or objectives but leaves level and lives alone', () => {
    gameState.score = 500;
    gameState.totalScore = 900;
    gameState.objectivesLeft = { violin: 7 };
    resetZenState();
    expect(gameState.mode).toBe('zen');
    expect(isZenMode()).toBe(true);
    expect(gameState.movesLeft).toBe(Infinity);
    expect(gameState.timer).toBe(0);
    // Playable, like No timer levels.
    expect(gameState.timerActive).toBe(true);
    expect(gameState.score).toBe(0);
    expect(gameState.totalScore).toBe(0);
    expect(gameState.matchCount).toBe(0);
    expect(gameState.longestCombo).toBe(0);
    expect(gameState.objectivesLeft).toEqual({});
    expect(gameState.level).toBe(4);
    expect(gameState.lives).toBe(3);
    expect(gameState.levelComplete).toBe(false);
  });

  test('resetGameState in zen mode ignores a level config and the Level timer setting', () => {
    gameState.mode = 'zen';
    gameState.timerMode = 'normal';
    resetGameState({
      moves: 15,
      objectives: [{ label: 'violin', count: 5 }],
      timer: 75,
    });
    expect(gameState.mode).toBe('zen');
    expect(gameState.movesLeft).toBe(Infinity);
    expect(gameState.timer).toBe(0);
    expect(gameState.objectivesLeft).toEqual({});
  });

  test('resetGameState in levels mode keeps the level limits', () => {
    resetGameState({
      moves: 15,
      objectives: [{ label: 'violin', count: 5 }],
      timer: 75,
    });
    expect(gameState.mode).toBe('levels');
    expect(gameState.movesLeft).toBe(15);
    expect(gameState.timer).toBe(75);
    expect(gameState.objectivesLeft.violin).toBe(5);
  });
});
