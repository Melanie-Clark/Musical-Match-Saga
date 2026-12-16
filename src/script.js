
// script.js - Application initialization and event binding

import { setBoardControllerDeps } from './boardController.js';
import { showElement, hideElement, announce } from './utils.js';
import { updateMovesDisplay } from './ui.js';
import { gameState, isZenMode } from './gameState.js';
import { pauseTimerForModal, resumeTimerAfterModal, pauseTimer, resumeTimer } from './timer.js';
import * as dom from './domElements.js';
import {
  showMenu,
  hideGameOver,
  startGame,
  replayTutorial,
  startZenMode,
  endZenSession,
  hideZenSummary,
  continueGame,
  restartLevel,
  nextLevel,
  goHome,
  handleSavedGameChangedElsewhere,
  showLeaderboard,
  hideLeaderboard,
  setTimerMode,
  useThisTab,
  leaveForOtherTab,
  restartTimerForLevel,
  autoSaveProgress
} from './gameController.js';
import { STORAGE_KEY, getTimerMode, canSave, saveGameProgress, loadGameProgress } from './storage.js';
import { reportSaveFailureOnce } from './saveFailureNotice.js';
import { recordKeepGoing, evaluateAchievements, renderAchievementsScreen } from './achievements.js';
import { KEEP_GOING_MOVES } from './constants.js';


/* -----------------------------------
   EVENT BINDING
----------------------------------- */

function bindEvents() {
  // Play Game button event
  if (dom.playButton) {
    dom.playButton.addEventListener('click', startGame);
  }

  // Zen mode button event
  if (dom.zenButton) {
    dom.zenButton.addEventListener('click', startZenMode);
  }

  // End session (Zen) shows the session summary; from there the player can
  // keep playing the same session or go home (which saves nothing in Zen).
  if (dom.endZenSessionBtn) {
    dom.endZenSessionBtn.addEventListener('click', endZenSession);
  }
  if (dom.zenSummaryContinueBtn) {
    dom.zenSummaryContinueBtn.addEventListener('click', hideZenSummary);
  }
  if (dom.zenSummaryHomeBtn) {
    dom.zenSummaryHomeBtn.addEventListener('click', goHome);
  }

  // Continue Game button event
  if (dom.continueButton) {
    dom.continueButton.addEventListener('click', continueGame);
  }

  // Home button event (during gameplay)
  if (dom.homeBtn) {
    dom.homeBtn.addEventListener('click', () => {
      // Only show confirm modal if in game (board is visible)
      if (!dom.gameBoardContainer.classList.contains('hidden')) {
        const modal = document.getElementById('confirmHomeModal');
        modal.classList.remove('hidden');
        const saveWorks = canSave();
        const inZenMode = gameState.mode === 'zen';
        const confirmHomeText = document.getElementById('confirmHomeText');
        if (confirmHomeText) {
          confirmHomeText.textContent = inZenMode
            ? 'Zen mode is not saved, so this session will end.'
            : saveWorks
              ? "We'll save your progress so you can carry on later."
              : "Your browser is blocking storage, so your progress won't be saved.";
        }
        const confirmHomeButton = document.getElementById('confirmHomeBtn');
        if (confirmHomeButton) {
          confirmHomeButton.textContent = !inZenMode && saveWorks ? 'Save and go home' : 'Go home';
        }

        const wasRunning = pauseTimerForModal(gameState);
        const closeBtn = document.getElementById('closeConfirmHomeModal');
        if (closeBtn) {closeBtn.focus();}

        function cleanup() {
          modal.classList.add('hidden');
          confirmBtn.removeEventListener('click', handleConfirm);
          cancelBtn.removeEventListener('click', handleCancel);
          closeBtn.removeEventListener('click', handleClose);
          closeBtn.removeEventListener('keydown', handleCloseKey);
        }

        function handleConfirm() {
          cleanup();
          goHome();
        }
        function handleCancel() {
          cleanup();
          resumeTimerAfterModal(gameState, wasRunning, restartTimerForLevel);
        }
        function handleClose() {
          cleanup();
          resumeTimerAfterModal(gameState, wasRunning, restartTimerForLevel);
        }
        function handleCloseKey(e) {
          if (e.key === 'Enter' || e.key === ' ') {
            handleClose();
          }
        }

        const confirmBtn = document.getElementById('confirmHomeBtn');
        const cancelBtn = document.getElementById('cancelHomeBtn');
        confirmBtn.addEventListener('click', handleConfirm);
        cancelBtn.addEventListener('click', handleCancel);
        closeBtn.addEventListener('click', handleClose);
        closeBtn.addEventListener('keydown', handleCloseKey);
      } else {
        goHome();
      }
    });
  }

  // Restarting from the menu clears the save, so ask first.
  const restartGameDialog = document.getElementById('confirmRestartGameDialog');
  const keepProgressBtn = document.getElementById('keepProgressBtn');
  const startAgainBtn = document.getElementById('startAgainBtn');
  if (dom.restartGameBtn && restartGameDialog && keepProgressBtn && startAgainBtn) {
    dom.restartGameBtn.addEventListener('click', () => {
      if (restartGameDialog.open) {return;}
      restartGameDialog.returnValue = '';
      restartGameDialog.showModal();
      keepProgressBtn.focus();
    });
    keepProgressBtn.addEventListener('click', () => restartGameDialog.close());
    startAgainBtn.addEventListener('click', () => restartGameDialog.close('restart'));
    restartGameDialog.addEventListener('close', () => {
      if (restartGameDialog.returnValue === 'restart') {
        startGame();
      } else {
        dom.restartGameBtn.focus();
      }
    });
  }

  // Restart modal events
  if (dom.confirmRestartBtn) {
    dom.confirmRestartBtn.addEventListener('click', restartLevel);
  }
  if (dom.cancelRestartBtn) {
    dom.cancelRestartBtn.addEventListener('click', () => {
      hideElement(dom.restartLevelModal);
    });
  }
  if (dom.closeRestartModal) {
    dom.closeRestartModal.addEventListener('click', () => {
      hideElement(dom.restartLevelModal);
    });
  }

  // Next level modal events
  if (dom.confirmNextLevelBtn) {
    dom.confirmNextLevelBtn.addEventListener('click', nextLevel);
  }
  if (dom.nextLevelHomeBtn) {
    dom.nextLevelHomeBtn.addEventListener('click', () => {
      goHome();
    });
  }

  // How to play modal events
  if (dom.howToPlayBtn) {
    dom.howToPlayBtn.addEventListener('click', () => {
      showElement(dom.howToPlayModal);
    });
  }
  if (dom.closeHowToPlay) {
    dom.closeHowToPlay.addEventListener('click', () => {
      hideElement(dom.howToPlayModal);
    });
  }
  if (dom.howToPlayModal) {
    const tutorialLink = dom.howToPlayModal.querySelector('#playTutorialLink');
    if (tutorialLink) {
      tutorialLink.addEventListener('click', (e) => {
        e.preventDefault();
        hideElement(dom.howToPlayModal);
        replayTutorial();
      });
    }
  }

  // Achievements screen events
  if (dom.achievementsBtn) {
    dom.achievementsBtn.addEventListener('click', () => {
      showElement(dom.achievementsModal);
      renderAchievementsScreen(dom.achievementsList);
    });
  }
  if (dom.closeAchievementsBtn) {
    dom.closeAchievementsBtn.addEventListener('click', () => {
      hideElement(dom.achievementsModal);
    });
  }

  // Leaderboard modal events
  if (dom.leaderboardBtn) {
    dom.leaderboardBtn.addEventListener('click', showLeaderboard);
  }
  if (dom.closeLeaderboard) {
    dom.closeLeaderboard.addEventListener('click', hideLeaderboard);
  }
  if (dom.leaderboardModal) {
    dom.leaderboardModal.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {hideLeaderboard();}
    });
  }

  // Game over modal events
  if (dom.gameOverPlayAgainBtn) {
    dom.gameOverPlayAgainBtn.addEventListener('click', () => {
      hideGameOver();
      startGame();
    });
  }
  if (dom.gameOverHomeBtn) {
    dom.gameOverHomeBtn.addEventListener('click', () => {
      hideGameOver();
      showMenu();
    });
  }

  // Saved game changed in another tab
  if (dom.otherTabUseThisBtn) {
    dom.otherTabUseThisBtn.addEventListener('click', useThisTab);
  }
  if (dom.otherTabGoHomeBtn) {
    dom.otherTabGoHomeBtn.addEventListener('click', leaveForOtherTab);
  }

  // Congratulations modal events
  if (dom.congratsPlayAgainBtn) {
    dom.congratsPlayAgainBtn.addEventListener('click', () => {
      hideElement(dom.congratsModal);
      startGame();
    });
  }
  if (dom.congratsHomeBtn) {
    dom.congratsHomeBtn.addEventListener('click', () => {
      hideElement(dom.congratsModal);
      showMenu();
    });
  }

  // Keep going modal events
  if (dom.keepGoingKeepBtn) {
    dom.keepGoingKeepBtn.addEventListener('click', async () => {
      gameState.movesLeft = Math.max(
        0,
        gameState.movesLeft + KEEP_GOING_MOVES
      );
      gameState.keepGoingUsed = true;
      recordKeepGoing();
      evaluateAchievements();
      updateMovesDisplay(dom.movesDisplay, gameState.movesLeft);
      autoSaveProgress();

      const wasRunning = gameState.modalWasRunning;
      hideElement(document.getElementById('keepGoingModal'));
      gameState.modalWasRunning = false;
      resumeTimerAfterModal(gameState, wasRunning, restartTimerForLevel);
      announce(`${KEEP_GOING_MOVES} moves added. Keep playing.`);
    });
  }

  if (dom.keepGoingEndBtn) {
    dom.keepGoingEndBtn.addEventListener('click', async () => {
      gameState.keepGoingUsed = true;
      saveGameProgress(gameState, []);

      const wasRunning = gameState.modalWasRunning;
      gameState.modalWasRunning = false;
      const restartLevelModal = document.getElementById('restartLevelModal');
      const confirmRestartBtn = document.getElementById('confirmRestartBtn');
      const confirmNextLevelBtn = document.getElementById('confirmNextLevelBtn');
      const { handleLevelLose } = await import('./levelOutcomes.js');

      if (gameState.levelComplete) {return;}

      handleLevelLose(restartLevelModal, confirmRestartBtn, confirmNextLevelBtn);
      hideElement(document.getElementById('keepGoingModal'));
      resumeTimerAfterModal(gameState, wasRunning, restartTimerForLevel);
    });
  }
}


/* -----------------------------------
   INITIALIZATION
----------------------------------- */

function init() {
  setBoardControllerDeps({
    gameBoard: dom.gameBoard,
    movesDisplay: dom.movesDisplay,
    scoreDisplay: dom.scoreDisplay,
    totalScoreDisplay: dom.totalScoreDisplay,
    matchesDisplay: dom.matchesDisplay
  });

  bindEvents();

  // Show the achievements badges (locked and unlocked) from the home screen.
  if (dom.achievementsList) {
    renderAchievementsScreen(dom.achievementsList);
  }

  // Timer setting (separate from the saved game)
  setTimerMode(getTimerMode());
  const timerSelect = document.getElementById('timerModeSelect');
  if (timerSelect) {
    timerSelect.value = gameState.timerMode;
    timerSelect.addEventListener('change', () => setTimerMode(timerSelect.value));
  }

  showMenu({ moveFocus: false });

  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      handleSavedGameChangedElsewhere();
    }
  });

  // Pause the countdown while the tab is hidden, and save the current timer
  // when the page is hidden or closed during a level.
  let pausedByVisibility = false;
  const levelInProgress = () =>
    Boolean(dom.gameBoardContainer) &&
    !dom.gameBoardContainer.classList.contains('hidden') &&
    !gameState.levelComplete;
  const saveActiveLevel = () => {
    if (
      levelInProgress() &&
      !isZenMode() &&
      !document.querySelector('.tutorial-overlay') &&
      (!dom.otherTabModal || dom.otherTabModal.classList.contains('hidden'))
    ) {
      if (gameState.isResolving) {
        const savedProgress = loadGameProgress();
        if (savedProgress) {
          const saved = saveGameProgress(
            { ...savedProgress, timer: gameState.timer },
            savedProgress.boardState || []
          );
          if (!saved) {reportSaveFailureOnce();}
        }
        return;
      }
      autoSaveProgress();
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (levelInProgress() && pauseTimer(gameState)) {pausedByVisibility = true;}
      saveActiveLevel();
    } else {
      if (pausedByVisibility && levelInProgress()) {resumeTimer(gameState);}
      pausedByVisibility = false;
    }
  });

  window.addEventListener('pagehide', saveActiveLevel);
}

document.addEventListener('DOMContentLoaded', init);
