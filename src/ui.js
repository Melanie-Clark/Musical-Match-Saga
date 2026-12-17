import { formatScore } from './utils.js';
import {
  gameBoardContainer,
  scoreMovesWrapper,
  levelDisplay,
  totalScoreDisplay
} from './domElements.js';

export function showMenuPage(heading, subtitle, menu, gameBoard, movesDisplay, scoreDisplay, timerDisplay, livesDisplay, restartContainer) {
  const elementsToShow = [heading, subtitle, menu];
  const elementsToHide = [
    gameBoard,
    movesDisplay,
    scoreDisplay,
    timerDisplay,
    livesDisplay,
    restartContainer,
    gameBoardContainer,
    scoreMovesWrapper,
    levelDisplay,
    totalScoreDisplay
  ];

  elementsToShow.forEach(el => el?.classList.remove('hidden'));
  elementsToHide.forEach(el => el?.classList.add('hidden'));
}

export function updateLivesDisplay(livesDisplay, lives) {
  livesDisplay.innerHTML = `<span aria-hidden="true">❤️</span> Lives: ${lives}`;
}

export function updateMovesDisplay(movesDisplay, movesLeft) {
  movesDisplay.textContent = `Moves: ${movesLeft}`;
}

export function updateScoreDisplay(scoreDisplay, score) {
  scoreDisplay.textContent = `Score: ${formatScore(score)}`;
}

export function updateTotalScoreDisplay(totalScoreDisplay, totalScore) {
  if (totalScoreDisplay) {
    totalScoreDisplay.textContent = `Total Score: ${formatScore(totalScore)}`;
  }
}

export function updateHighScoreDisplay(highScoreDisplay, highScore) {
  if (highScoreDisplay) {
    highScoreDisplay.textContent = `Best Score: ${formatScore(highScore)}`;
    highScoreDisplay.classList.remove('hidden');
  }
}


export function updateObjectiveCounters(objectiveCountersContainer, objectives, state, animateChanges = false) {
  if (!objectiveCountersContainer) { return; }
  const previousValues = Array.from(objectiveCountersContainer.children, counter => Number(counter.dataset.value));
  objectiveCountersContainer.innerHTML = objectives
    .map((obj, index) => {
      const left = state.objectivesLeft?.[obj.label] ?? obj.count;
      const previousValue = previousValues[index];
      const decreased = animateChanges && Number.isFinite(previousValue) && left < previousValue;
      const classes = [];

      if (left <= 0) {
        classes.push('done');
        if (decreased && previousValue > 0) { classes.push('objective-counter-complete-pop'); }
        const name = obj.label.charAt(0).toUpperCase() + obj.label.slice(1);
        return `<span class="${classes.join(' ')}" data-value="${left}" role="img" aria-label="${name}: done"><span class="objective-symbol">${obj.symbol}</span>: ✓</span>`;
      }

      if (decreased) { classes.push('objective-counter-pulse'); }
      const classAttribute = classes.length ? ` class="${classes.join(' ')}"` : '';
      return `<span${classAttribute} data-value="${left}">${obj.symbol}: ${left}</span>`;
    })
    .join('');
}

export function updateTimerDisplay(timerDisplay, timer) {
  if (!timerDisplay) { return; }

  timerDisplay.textContent = `Time: ${timer}s`;
  if (timerDisplay.classList) {
    timerDisplay.classList.toggle('low-time', timer <= 10 && timer > 0);
  }
}
