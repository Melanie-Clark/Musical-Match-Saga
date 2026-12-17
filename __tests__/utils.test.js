import { showElement, hideElement, announce, formatScore, prefersReducedMotion } from '../src/utils.js';
import { srAnnouncer } from '../src/domElements.js';

describe('utils', () => {
  test('showElement removes hidden class', () => {
    const el = document.createElement('div');
    el.classList.add('hidden');
    showElement(el);
    expect(el.classList.contains('hidden')).toBe(false);
  });

  test('hideElement adds hidden class', () => {
    const el = document.createElement('div');
    hideElement(el);
    expect(el.classList.contains('hidden')).toBe(true);
  });

  test('showElement does nothing if element is null', () => {
    expect(() => showElement(null)).not.toThrow();
  });

  test('hideElement does nothing if element is null', () => {
    expect(() => hideElement(null)).not.toThrow();
  });
});

describe('announce', () => {
  let announcer;

  beforeEach(() => {
    document.body.appendChild(srAnnouncer);
  });

  afterEach(() => {
    announcer.remove();
  });

  test('writes the message to the sr-announcer element', () => {
    jest.useFakeTimers();
    announce('Level complete!');
    jest.advanceTimersByTime(50);
    expect(announcer.textContent).toBe('Level complete!');
    jest.useRealTimers();
  });

  test('clears the region immediately so repeated messages still fire aria-live', () => {
    jest.useFakeTimers();
    announcer.textContent = 'Level complete!';
    announce('Level complete!');
    expect(announcer.textContent).toBe('');
    jest.advanceTimersByTime(50);
    expect(announcer.textContent).toBe('Level complete!');
    jest.useRealTimers();
  });

  test('does nothing when the announcer element is missing', () => {
    announcer.remove();
    expect(() => announce('Hello')).not.toThrow();
  });

  test('does nothing for an empty message', () => {
    announcer.textContent = 'previous';
    announce('');
    expect(announcer.textContent).toBe('previous');
  });

  test('formatScore adds thousands separators', () => {
    expect(formatScore(0)).toBe('0');
    expect(formatScore(1240)).toBe('1,240');
    expect(formatScore(113580)).toBe('113,580');
  });
});

describe('prefersReducedMotion', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    if (originalMatchMedia === undefined) {
      delete window.matchMedia;
    } else {
      window.matchMedia = originalMatchMedia;
    }
  });

  test('returns true when the reduced motion media query matches', () => {
    window.matchMedia = jest.fn(() => ({ matches: true }));
    expect(prefersReducedMotion()).toBe(true);
  });

  test('returns false when the reduced motion media query does not match', () => {
    window.matchMedia = jest.fn(() => ({ matches: false }));
    expect(prefersReducedMotion()).toBe(false);
  });

  test('returns false when matchMedia is unavailable', () => {
    delete window.matchMedia;
    expect(prefersReducedMotion()).toBe(false);
  });
});
