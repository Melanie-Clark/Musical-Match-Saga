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

describe('guided tutorial', () => {
  beforeEach(async () => {
    jest.resetModules();
    document.body.innerHTML = '<div id="gameBoard"></div><div id="srAnnouncements"></div>';
    localStorage.clear();
    ({ showTutorial, hideTutorialOverlay } = await import('../src/tutorial.js'));
    utils = await import('../src/utils.js');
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

  test('adapts moves/timer copy and highlights to the active timer mode', () => {
    document.body.innerHTML =
      '<div id="gameBoard"></div>' +
      '<div id="movesDisplay"></div>' +
      '<div id="timerDisplay"></div>' +
      '<div id="srAnnouncements"></div>';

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
});
