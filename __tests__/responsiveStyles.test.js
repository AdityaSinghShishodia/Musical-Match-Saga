import fs from 'fs';
import path from 'path';

const gameCss = fs.readFileSync(path.resolve(__dirname, '..', 'styles', 'game.css'), 'utf8');
const homeCss = fs.readFileSync(path.resolve(__dirname, '..', 'styles', 'home.css'), 'utf8');
const modalCss = fs.readFileSync(path.resolve(__dirname, '..', 'styles', 'modals.css'), 'utf8');

function ruleFrom(css, selector) {
  const start = css.indexOf(selector + ' {');
  if (start === -1) {throw new Error('Missing rule: ' + selector);}
  return css.slice(start, css.indexOf('}', start) + 1);
}

function blockFrom(css, marker) {
  const start = css.indexOf(marker);
  if (start === -1) {throw new Error('Missing block: ' + marker);}
  let depth = 0;
  for (let i = start; i < css.length; i++) {
    if (css[i] === '{') {depth++;}
    if (css[i] === '}') {
      depth--;
      if (depth === 0) {return css.slice(start, i + 1);}
    }
  }
  throw new Error('Unclosed block: ' + marker);
}

describe('responsive style rules that make the game fit different screens', () => {
  test('sideways phones: landscape media query (max-height 500px) puts stats beside the board', () => {
    const block = blockFrom(
      gameCss,
      '@media (orientation: landscape) and (max-height: 500px)'
    );

    expect(block).toMatch(/#game-board-container\s*\{[^}]*flex-direction:\s*row/);
    expect(block).toMatch(/#score-moves-wrapper\s*\{/);
  });

  test('board size: #gameBoard width and height are the same and use both cqmin and the maximum width', () => {
    const boardRule = ruleFrom(gameCss, '#gameBoard');
    const width = boardRule.match(/width:\s*([^;]+);/);
    const height = boardRule.match(/height:\s*([^;]+);/);

    expect(width).not.toBeNull();
    expect(height).not.toBeNull();
    expect(width[1]).toBe(height[1]);
    expect(width[1]).toMatch(/100cqmin/);
    expect(width[1]).toMatch(/var\(--board-max-width\)/);
  });

  test('dialogs: .modal has overflow-y auto so long dialogs scroll', () => {
    const modalRule = ruleFrom(modalCss, '.modal');
    expect(modalRule).toMatch(/overflow-y:\s*auto/);
  });

  test('notches: home and game screens use all the safe-area-inset values they use today', () => {
    const gameRule = ruleFrom(gameCss, '.container.game-active');
    expect(gameRule).toMatch(/env\(\s*safe-area-inset-top/);
    expect(gameRule).toMatch(/env\(\s*safe-area-inset-right/);
    expect(gameRule).toMatch(/env\(\s*safe-area-inset-bottom/);
    expect(gameRule).toMatch(/env\(\s*safe-area-inset-left/);

    const homeRule = ruleFrom(homeCss, '.home-active.container');
    expect(homeRule).toMatch(/env\(\s*safe-area-inset-top/);
    expect(homeRule).toMatch(/env\(\s*safe-area-inset-bottom/);
  });
});
