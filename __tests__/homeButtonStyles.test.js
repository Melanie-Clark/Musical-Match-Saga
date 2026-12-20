import fs from 'fs';
import path from 'path';

// Issue #325: the home screen keeps one filled main button (Play Game, or
// Continue Your Adventure when a save exists), outlines the other buttons
// like the modals' Cancel buttons, and makes Restart Game a quiet text-style
// button. The checks read home.css the same way the other style tests do.

const css = fs.readFileSync(path.resolve(__dirname, '..', 'styles', 'home.css'), 'utf8').replace(/\r\n/g, '\n');
const baseCss = fs.readFileSync(path.resolve(__dirname, '..', 'styles', 'base.css'), 'utf8').replace(/\r\n/g, '\n');

function ruleBody(header) {
  const start = css.indexOf(header);
  if (start === -1) {throw new Error('Missing rule: ' + header);}
  const open = css.indexOf('{', start);
  const close = css.indexOf('}', open);
  if (open === -1 || close === -1) {throw new Error('Unclosed rule: ' + header);}
  return css.slice(open + 1, close);
}

describe('home screen button styles (#325)', () => {
  test('only the play and continue buttons are the filled main action', () => {
    const main = ruleBody('#playBtn,\n#continueBtn {');
    expect(main).toMatch(/background:\s*linear-gradient/);
    expect(main).toMatch(/color:\s*#fff/);
    expect(main).not.toMatch(/border:/);
    const second = ruleBody('#howToPlayBtn,\n#zenBtn,\n#achievementsBtn,\n#leaderboardBtn {');
    expect(second).not.toMatch(/linear-gradient/);
    // A separate Zen rule could override the shared outline, including on hover.
    expect(css).not.toMatch(/#zenBtn\b[^{]*\{[^}]*linear-gradient/);
    const restart = ruleBody('#restartGameBtn {');
    expect(restart).not.toMatch(/linear-gradient/);
  });

  test('second-level buttons are outlined like the modals Cancel buttons', () => {
    const second = ruleBody('#howToPlayBtn,\n#zenBtn,\n#achievementsBtn,\n#leaderboardBtn {');
    expect(second).toMatch(/background:\s*transparent/);
    expect(second).toMatch(/border:\s*2px solid var\(--color-primary\)/);
  });

  test('restart game is a quiet text-style button', () => {
    const restart = ruleBody('#restartGameBtn {');
    expect(restart).toMatch(/background:\s*transparent/);
    expect(restart).toMatch(/border:\s*none/);
    expect(restart).not.toMatch(/box-shadow/);
  });

  test('the shared button chrome no longer paints every button with the purple gradient', () => {
    const shared = ruleBody('#playBtn,\n#howToPlayBtn,\n#zenBtn,\n#leaderboardBtn,\n#continueBtn,\n#restartGameBtn,\n#achievementsBtn {');
    expect(shared).not.toMatch(/linear-gradient/);
    expect(shared).not.toMatch(/background:/);
  });

  test('buttons keep a visible focus outline from the global focus rule', () => {
    expect(baseCss).toMatch(/button:focus-visible[\s\S]*outline:\s*3px solid var\(--color-primary\)/);
  });

  test('Zen mode and Achievements icons have the same size as other menu icons', () => {
    const icons = ruleBody('#playBtn .menu-icon,\n#howToPlayBtn .menu-icon,\n#zenBtn .menu-icon,\n#leaderboardBtn .menu-icon,\n#restartGameBtn .menu-icon,\n#achievementsBtn .menu-icon {');
    expect(icons).toMatch(/font-size:\s*1\.3em/);
  });
});
