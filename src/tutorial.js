// tutorial.js - Guided tutorial for first-time players

import { announce } from './utils.js';
import { setTileData } from './board.js';
import { INITIAL_LIVES, TIMER_MODES, DEFAULT_TIMER_MODE } from './constants.js';
import { gameState } from './gameState.js';
import { getLevelConfig } from './levels.js';
import { hasTutorialCompleted, markTutorialCompleted, resetTutorialStatus } from './storage.js';
import { gameBoard } from './domElements.js';

/**
 * Check if the tutorial has been completed.
 * @returns {boolean}
 */
export function hasCompletedTutorial() {
  return hasTutorialCompleted();
}

/**
 * Mark the tutorial as completed in storage.
 */
export function markTutorialCompletedWrapper() {
  markTutorialCompleted();
}

/**
 * Reset the tutorial status, clearing the completed flag.
 * Useful for replaying the tutorial from How to Play.
 */
export function resetTutorialStatusWrapper() {
  resetTutorialStatus();
}

// Aborts the listeners attached to board cells for the current step, so a
// closed or skipped tutorial cannot be reopened by activating a cell later.
let stepAbortController = null;
let previouslyFocusedElement = null;
let hiddenBackgroundElements = [];

function resolveTimerMode(timerMode) {
  if (timerMode && TIMER_MODES[timerMode]) {
    return timerMode;
  }
  if (gameState.timerMode && TIMER_MODES[gameState.timerMode]) {
    return gameState.timerMode;
  }
  return DEFAULT_TIMER_MODE;
}

function buildTutorialSteps(options = {}) {
  const levelConfig = options.levelConfig || getLevelConfig(1);
  const moves = levelConfig?.moves ?? 15;
  const baseTimer = levelConfig?.timer ?? 75;
  const timerMode = resolveTimerMode(options.timerMode);
  const timerFactor = TIMER_MODES[timerMode].factor;
  const timerSeconds = baseTimer * timerFactor;

  const objectivesSummary = Array.isArray(levelConfig?.objectives) && levelConfig.objectives.length > 0
    ? levelConfig.objectives.map((o) => `${o.count} ${o.label}${o.count === 1 ? '' : 's'}`).join(' and ')
    : '5 violins and 5 pianos';

  const movesTimerStep = timerMode === 'off'
    ? {
      id: 'moves-timer',
      title: 'Watch Your Moves',
      description:
        `You have ${moves} moves to complete the objectives. The timer is turned off in your settings, ` +
        'so take your time. Running out of moves ends the level!',
      highlight: 'moves',
      announcement: 'Watch your moves counter',
      keyBindings: ['Tab to move between controls, Esc to close'],
    }
    : {
      id: 'moves-timer',
      title: 'Watch the Moves and Timer',
      description:
        `You have ${moves} moves to complete the objectives. The timer counts down from ${timerSeconds} seconds. ` +
        'Watch both: running out of moves or time ends the level!',
      highlight: 'moves-timer',
      announcement: 'Watch the moves and timer',
      keyBindings: ['Tab to reach Swap Highlighted Tiles, then press Enter or Space to activate it']
    };

  return [
    {
      id: 'make-swap',
      title: 'Make Your First Match',
      description:
        'Swap two adjacent tiles to create a match of 3 or more identical symbols. ' +
        'Try swapping the violin tile next to the piano tile to make a match!',
      highlight: 'swap',
      announcement: 'Swap two adjacent tiles to make a match',
      keyBindings: ['Tab to move between controls, Enter or Space to swap, Esc to close'],
    },
    {
      id: 'objectives',
      title: 'Check the Objectives',
      description:
        'Above the board you\'ll see objectives, the items you need to collect. ' +
        `In this level, collect ${objectivesSummary}. Watch the counters above the board!`,
      highlight: 'objectives',
      announcement: 'Check the objectives above the board',
      keyBindings: ['Tab to move between controls, Esc to close'],
    },
    movesTimerStep,
    {
      id: 'lives',
      title: 'Lives',
      description:
        `You start with ${INITIAL_LIVES} lives. A life is lost every time you don't complete a level. ` +
        `When you run out of lives, the game ends!`,
      highlight: 'lives',
      announcement: 'Watch your lives counter',
      keyBindings: ['Tab to move between controls, Esc to close'],
    },
  ];
}

function insertTutorialStyles() {
  if (document.querySelector('style#tutorial-styles')) { return; }

  const style = document.createElement('style');
  style.id = 'tutorial-styles';
  style.textContent = `
    .tutorial-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.4);
      z-index: 1000;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }

    .tutorial-step {
      background: white;
      padding: 24px;
      border-radius: 16px;
      max-width: 500px;
      width: 90%;
      max-height: 80vh;
      overflow-y: auto;
      position: relative;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
      z-index: 1001;
    }

    .tutorial-step-title {
      margin: 0 0 16px;
      font-size: 1.25rem;
      font-weight: 700;
      color: #2d1b69;
    }

    .tutorial-step-desc {
      margin: 0 0 24px;
      line-height: 1.5;
      color: #333;
      font-size: 0.95rem;
    }

    .tutorial-step-keys {
      margin: 0 0 20px;
      font-size: 0.85rem;
      color: #666;
    }

    .tutorial-step-skip {
      position: absolute;
      top: 8px;
      right: 8px;
      background: none;
      border: none;
      color: #666;
      font-size: 0.85rem;
      cursor: pointer;
      padding: 4px 8px;
      border-radius: 4px;
    }

    .tutorial-step-skip:hover {
      background: #f0f0f0;
    }

    .tutorial-hint {
      background: #e8deff;
      border: 2px solid #b9a8e8;
      border-radius: 16px;
      padding: 8px 12px;
      margin: 8px 0;
      font-size: 0.85rem;
    }

    .tutorial-close {
      position: absolute;
      top: 8px;
      right: 8px;
      width: 24px;
      height: 24px;
      background: none;
      border: none;
      cursor: pointer;
      font-size: 1.2rem;
      color: #666;
    }

    .tutorial-close:hover {
      color: #2d1b69;
    }

    .tutorial-highlight {
      border: 2px solid #2d1b69 !important;
    }
  `;
  document.head.appendChild(style);
}

function removeTutorialStyles() {
  document.querySelector('style#tutorial-styles')?.remove();
}

function highlightElement(selector, className = 'tutorial-highlight') {
  const el = document.querySelector(selector);
  if (el) {
    el.classList.add(className);
  }
}

function unhighlightAll() {
  const highlighted = document.querySelectorAll('.tutorial-highlight');
  highlighted.forEach((el) => el.classList.remove('tutorial-highlight'));
}

function markBackgroundInert(overlay) {
  restoreBackgroundInert();
  const siblings = Array.from(document.body.children).filter(
    (el) => el !== overlay && el.id !== 'srAnnouncements'
  );
  hiddenBackgroundElements = siblings.map((el) => {
    const prevAriaHidden = el.getAttribute('aria-hidden');
    const prevInert = el.inert;
    el.setAttribute('aria-hidden', 'true');
    el.inert = true;
    return { el, prevAriaHidden, prevInert };
  });
}

function restoreBackgroundInert() {
  hiddenBackgroundElements.forEach(({ el, prevAriaHidden, prevInert }) => {
    if (prevAriaHidden === null) {
      el.removeAttribute('aria-hidden');
    } else {
      el.setAttribute('aria-hidden', prevAriaHidden);
    }
    el.inert = Boolean(prevInert);
  });
  hiddenBackgroundElements = [];
}

function restorePreviousFocus() {
  const target = previouslyFocusedElement;
  previouslyFocusedElement = null;
  if (target && target !== document.body && document.contains(target) && typeof target.focus === 'function') {
    target.focus();
  }
}

function showTutorialStep(stepIndex, onComplete, steps) {
  hideTutorialOverlay();
  insertTutorialStyles();

  stepAbortController = new AbortController();
  const { signal } = stepAbortController;

  const activeSteps = steps || buildTutorialSteps();
  const step = activeSteps[stepIndex];

  // Unhighlight everything first
  unhighlightAll();

  // Highlight the appropriate element(s) for this step
  if (step.highlight === 'swap') {
    highlightElement('.cell[data-row="2"][data-col="2"]');
    highlightElement('.cell[data-row="2"][data-col="1"]');
  } else if (step.highlight === 'objectives') {
    highlightElement('#objective-counters');
  } else if (step.highlight === 'moves-timer') {
    highlightElement('#movesDisplay');
    highlightElement('#timerDisplay');
  } else if (step.highlight === 'moves') {
    highlightElement('#movesDisplay');
  } else if (step.highlight === 'lives') {
    highlightElement('#livesDisplay');
  }

  // Create the overlay and step content
  const overlay = document.createElement('div');
  overlay.className = 'tutorial-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', `tutorial-step-title-${stepIndex}`);
  overlay.setAttribute('aria-describedby', `tutorial-step-desc-${stepIndex}`);
  overlay.tabIndex = -1;

  // Close button
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'tutorial-close';
  closeBtn.setAttribute('aria-label', 'Close tutorial');
  closeBtn.innerHTML = '×';
  closeBtn.addEventListener('click', () => {
    hideTutorial();
    restorePreviousFocus();
    if (onComplete) { onComplete(); }
  });

  // Step content
  const stepContent = document.createElement('div');
  stepContent.className = 'tutorial-step';
  stepContent.setAttribute('id', `tutorial-step-${stepIndex}`);

  // Key bindings
  const keysHtml = step.keyBindings
    .map((k) => `<span>${k}</span>`)
    .join(' ');

  const actionHtml = step.highlight === 'swap'
    ? '<button type="button" class="tutorial-step-action">Swap Highlighted Tiles</button>'
    : '';

  stepContent.innerHTML = `
    <h2 id="tutorial-step-title-${stepIndex}" class="tutorial-step-title">${step.title}</h2>
    <p id="tutorial-step-desc-${stepIndex}" class="tutorial-step-desc">${step.description}</p>
    <p class="tutorial-step-keys">Keyboard: ${keysHtml}</p>
    ${actionHtml}
    <button type="button" class="tutorial-step-skip">Skip</button>
  `;

  overlay.appendChild(stepContent);
  overlay.appendChild(closeBtn);
  document.body.appendChild(overlay);
  markBackgroundInert(overlay);

  if (step.announcement) {
    announce(step.announcement);
  }

  const advanceStep = () => {
    if (stepIndex < activeSteps.length - 1) {
      hideTutorial();
      showTutorialStep(stepIndex + 1, onComplete, activeSteps);
    } else {
      hideTutorial();
      restorePreviousFocus();
      if (onComplete) {
        onComplete();
      }
    }
  };

  if (step.highlight === 'swap') {
    const firstCell = document.querySelector('.cell[data-row="2"][data-col="1"]');
    const secondCell = document.querySelector('.cell[data-row="2"][data-col="2"]');
    const performHighlightedSwap = () => {
      if (firstCell && secondCell) {
        const firstSymbol = firstCell.textContent;
        const secondSymbol = secondCell.textContent;
        setTileData(firstCell, { symbol: secondSymbol, special: null });
        setTileData(secondCell, { symbol: firstSymbol, special: null });
        firstCell.dataset.symbol = secondSymbol;
        secondCell.dataset.symbol = firstSymbol;
      }
      advanceStep();
    };
    const actionBtn = stepContent.querySelector('.tutorial-step-action');
    if (actionBtn) {
      actionBtn.addEventListener('click', performHighlightedSwap);
    }
    [firstCell, secondCell].forEach((cell) => {
      if (!cell) { return; }
      cell.addEventListener('click', performHighlightedSwap, { once: true, signal });
      cell.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          performHighlightedSwap();
        }
      }, { once: true, signal });
    });
  }

  // Set up skip button
  const skipBtn = stepContent.querySelector('.tutorial-step-skip');
  skipBtn.addEventListener('click', advanceStep);

  // Set up keyboard navigation and focus trap
  setupKeyboardNavigation(overlay, skipBtn, onComplete);
}

function setupKeyboardNavigation(overlay, skipBtn, onComplete) {
  const focusableSelectors = [
    'button:not([disabled])',
    '[href]',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ];

  const getFocusableElements = () => Array.from(
    overlay.querySelectorAll(focusableSelectors.join(', '))
  );

  // Move focus into the dialog on entry
  const initialFocusables = getFocusableElements();
  if (initialFocusables.length > 0) {
    initialFocusables[0].focus();
  } else {
    overlay.focus();
  }

  overlay.addEventListener('keydown', (e) => {
    const focusableElements = getFocusableElements();
    if (e.key === 'Tab') {
      e.preventDefault();
      if (focusableElements.length === 0) {
        overlay.focus();
        return;
      }
      const currentIndex = focusableElements.indexOf(document.activeElement);
      let nextIndex;
      if (e.shiftKey) {
        nextIndex = currentIndex <= 0 ? focusableElements.length - 1 : currentIndex - 1;
      } else {
        nextIndex = currentIndex === -1 || currentIndex >= focusableElements.length - 1
          ? 0
          : currentIndex + 1;
      }
      focusableElements[nextIndex].focus();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (focusableElements.length > 0) {
        const currentIndex = focusableElements.indexOf(document.activeElement);
        const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % focusableElements.length;
        focusableElements[nextIndex].focus();
      }
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (focusableElements.length > 0) {
        const currentIndex = focusableElements.indexOf(document.activeElement);
        const prevIndex = currentIndex <= 0 ? focusableElements.length - 1 : currentIndex - 1;
        focusableElements[prevIndex].focus();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      hideTutorial();
      restorePreviousFocus();
      if (onComplete) { onComplete(); }
    }
  });

  // Make skip button reachable via Tab
  skipBtn.tabIndex = 0;
}

export function hideTutorialOverlay() {
  if (stepAbortController) {
    stepAbortController.abort();
    stepAbortController = null;
  }
  unhighlightAll();
  restoreBackgroundInert();
  const overlay = document.querySelector('.tutorial-overlay');
  if (overlay) {
    overlay.remove();
  }
  removeTutorialStyles();
}

function hideTutorial() {
  hideTutorialOverlay();
}

/**
 * Show the tutorial, calling onComplete when the player finishes or skips.
 * If the tutorial was already completed and options.force is not set, calls
 * onComplete immediately.
 * @param {Function} onComplete - Called when tutorial is done
 * @param {Object} [options] - Optional configuration ({ force, timerMode, levelConfig })
 */
export function showTutorial(onComplete, options = {}) {
  // If already completed, skip straight to game unless explicitly replaying
  if (!options.force && hasCompletedTutorial()) {
    if (onComplete) { onComplete(); }
    return;
  }

  previouslyFocusedElement = document.activeElement;

  // Set up the tutorial board cells in the DOM before showing the overlay
  setupTutorialBoard();

  const steps = buildTutorialSteps(options);

  let completed = false;
  const finishTutorial = () => {
    if (completed) { return; }
    completed = true;
    markTutorialCompleted();
    if (onComplete) { onComplete(); }
  };
  showTutorialStep(0, finishTutorial, steps);
}

/** Ensure the game board has tutorial cells pre-populated with a fixed layout
 * featuring one obvious match (violin next to piano in row 2).
 * Call this before showing the tutorial so highlights can find the cells.
 */
export function setupTutorialBoard() {
  // Create a fixed board with one obvious match:
  // Row 2, cols 1-2: piano, violin (adjacent, creating a match opportunity)
  // Row 2, cols 3-4: trumpet, drum
  // This ensures .cell[data-row="2"][data-col="2"] etc. exist in the DOM.

  const cellsToCreate = [
    // Row 2: piano, violin, piano at cols 0-2 (with pianos at (1,1) and (3,1))
    // so swapping highlighted (2,1) and (2,2) forms a 3-piano match immediately.
    { row: 2, col: 0, symbol: '🎹' },   // piano
    { row: 2, col: 1, symbol: '🎻' },   // violin (highlighted)
    { row: 2, col: 2, symbol: '🎹' },   // piano (highlighted)
    { row: 2, col: 3, symbol: '🎺' },   // trumpet
    { row: 2, col: 4, symbol: '🥁' },   // drum
    { row: 2, col: 5, symbol: '🎷' },   // saxophone
    { row: 2, col: 6, symbol: '🎵' },   // musical note

    // Fill remaining cells in row 2
    // (cols already set above are 0-6, so all covered)

    // Other rows - minimal content
    { row: 1, col: 0, symbol: '🎺' },
    { row: 1, col: 1, symbol: '🎹' },
    { row: 1, col: 2, symbol: '🎵' },
    { row: 1, col: 3, symbol: '🎹' },
    { row: 1, col: 4, symbol: '🥁' },
    { row: 1, col: 5, symbol: '🎺' },
    { row: 1, col: 6, symbol: '🎵' },

    { row: 3, col: 0, symbol: '🥁' },
    { row: 3, col: 1, symbol: '🎹' },
    { row: 3, col: 2, symbol: '🎷' },
    { row: 3, col: 3, symbol: '🥁' },
    { row: 3, col: 4, symbol: '🎺' },
    { row: 3, col: 5, symbol: '🎵' },
    { row: 3, col: 6, symbol: '🎹' },

    // Rows 0, 4, 5, 6 - just fill with random symbols
    // Row 0
    { row: 0, col: 0, symbol: '🎷' },
    { row: 0, col: 1, symbol: '🥁' },
    { row: 0, col: 2, symbol: '🎺' },
    { row: 0, col: 3, symbol: '🎵' },
    { row: 0, col: 4, symbol: '🎹' },
    { row: 0, col: 5, symbol: '🥁' },
    { row: 0, col: 6, symbol: '🎺' },

    // Row 4
    { row: 4, col: 0, symbol: '🎺' },
    { row: 4, col: 1, symbol: '🥁' },
    { row: 4, col: 2, symbol: '🎵' },
    { row: 4, col: 3, symbol: '🎹' },
    { row: 4, col: 4, symbol: '🥁' },
    { row: 4, col: 5, symbol: '🎺' },
    { row: 4, col: 6, symbol: '🎵' },

    // Row 5
    { row: 5, col: 0, symbol: '🎵' },
    { row: 5, col: 1, symbol: '🎹' },
    { row: 5, col: 2, symbol: '🥁' },
    { row: 5, col: 3, symbol: '🎺' },
    { row: 5, col: 4, symbol: '🎵' },
    { row: 5, col: 5, symbol: '🎹' },
    { row: 5, col: 6, symbol: '🥁' },

    // Row 6
    { row: 6, col: 0, symbol: '🎺' },
    { row: 6, col: 1, symbol: '🥁' },
    { row: 6, col: 2, symbol: '🎵' },
    { row: 6, col: 3, symbol: '🎹' },
    { row: 6, col: 4, symbol: '🥁' },
    { row: 6, col: 5, symbol: '🎺' },
    { row: 6, col: 6, symbol: '🎵' },
  ];

  // Ensure gameBoard exists and has the right structure
  const board = gameBoard;
  if (!board) { return; }

  // Clear existing board content
  board.innerHTML = '';

  // Create cells with proper data attributes for tutorial highlighting.
  // Keep background cells out of the keyboard tab order while the modal is open.
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 7; col++) {
      const cell = document.createElement('div');
      cell.classList.add('cell');
      cell.dataset.row = row;
      cell.dataset.col = col;
      cell.tabIndex = -1;
      cell.setAttribute('role', 'button');
      cell.draggable = false;

      const sym = cellsToCreate.find(c => c.row === row && c.col === col);
      const symbol = sym ? sym.symbol : '🎵';
      board.appendChild(cell);
      setTileData(cell, { symbol, special: null });
      cell.dataset.symbol = symbol;
    }
  }
}