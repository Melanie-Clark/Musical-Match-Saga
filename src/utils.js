// utils.js - General utility functions
import { srAnnouncer } from './domElements.js';

/**
 * Reports whether the player has asked for reduced motion.
 * Safe in environments without window or matchMedia.
 * @returns {boolean}
 */
export function prefersReducedMotion() {
  return typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Formats a score with thousands separators, using a fixed locale so it looks
 * the same for every player.
 * @param {number} n
 * @returns {string}
 */
export function formatScore(n) {
  return n.toLocaleString('en-GB');
}

export function showElement(element) {
  if (element) {
    element.classList.remove('hidden');
  }
}


export function hideElement(element) {
  if (element) {
    element.classList.add('hidden');
  }
}

/**
 * Announces a message to screen-reader users via the hidden #sr-announcer
 * live region. Clears the region first so repeated identical messages are
 * still announced (aria-live only fires on content change).
 * @param {string} message
 */
export function announce(message) {
  const announcer = srAnnouncer;
  if (!announcer || !message) {return;}
  announcer.textContent = '';
  // Force a reflow/microtask so identical consecutive messages re-announce.
  window.setTimeout(() => {
    announcer.textContent = message;
  }, 50);
}
