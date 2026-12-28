import fs from 'fs';
import path from 'path';

const css = fs.readFileSync(path.resolve(__dirname, '..', 'styles', 'home.css'), 'utf8').replace(/\r\n/g, '\n');
const baseCss = fs.readFileSync(path.resolve(__dirname, '..', 'styles', 'base.css'), 'utf8').replace(/\r\n/g, '\n');
const html = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');

function ruleBody(header, source = css) {
  const start = source.indexOf(header);
  if (start === -1) { throw new Error('Missing CSS rule: ' + header); }
  const open = source.indexOf('{', start);
  const close = source.indexOf('}', open);
  if (open === -1 || close === -1) { throw new Error('Unclosed CSS rule: ' + header); }
  return source.slice(open + 1, close);
}

describe('home screen button styles (#325) and layout (#601)', () => {
  test('only Play or Continue has a gradient background', () => {
    const main = ruleBody('#playBtn,\n#continueBtn {');
    expect(main).toMatch(/background:\s*linear-gradient/);
    expect(main).toMatch(/color:\s*#fff/);
    expect(main).not.toMatch(/border:/);

    expect(ruleBody('\n.home-menu-button {')).not.toMatch(/linear-gradient/);
    const restart = ruleBody('#restartGameBtn {');
    expect(restart).not.toMatch(/linear-gradient/);
  });

  test('the other four buttons share one solid purple look', () => {
    for (const id of ['zenBtn', 'howToPlayBtn', 'achievementsBtn', 'leaderboardBtn']) {
      expect(html).toContain(`id="${id}" class="home-menu-button"`);
    }
    const shared = ruleBody('\n.home-menu-button {');
    expect(shared).toMatch(/background:\s*var\(--color-primary\)/);
    expect(shared).toMatch(/color:\s*#fff/);
    expect(shared).toMatch(/border:\s*none/);
    expect(shared).toMatch(/border-radius:\s*16px/);
    expect(shared).toMatch(/font-size:\s*1rem/);
    expect(shared).toMatch(/min-height:\s*3\.25rem/);
    expect(shared).toMatch(/box-shadow:\s*0 3px 10px rgba\(88, 73, 199, 0\.25\)/);
    expect(ruleBody('\n  .home-menu-button:hover {')).toMatch(/background:\s*var\(--color-primary-dark\)/);
    // An id rule would beat the shared one and give a button its own look
    expect(css).not.toMatch(/#(?:zenBtn|howToPlayBtn|achievementsBtn|leaderboardBtn)\b[^{}]*\{[^}]*(?:background|color|padding|font-size|max-width):/);
  });

  test('restart is a quiet text-style button', () => {
    const restart = ruleBody('#restartGameBtn {');
    expect(restart).toMatch(/background:\s*transparent/);
    expect(restart).toMatch(/border:\s*none/);
    expect(restart).not.toMatch(/box-shadow/);
  });

  test('puts home actions in one centred column on the lilac, with no white card (#655)', () => {
    expect(css).not.toMatch(/max-width:\s*560px/);
    expect(css).not.toMatch(/0 8px 28px/);
    expect(css).toMatch(/#playBtn,[\s\S]*?#continueBtn\s*\{[\s\S]*?linear-gradient/);
    expect(html).toContain('id="playBtn"');
    expect(html).toContain('id="continueBtn"');

    const homeLayout = css.slice(css.indexOf('/* Home layout'));
    const column = homeLayout.match(/\.home-active\.container:not\(\.game-active\) \{([^}]*)\}/)[1];
    expect(column).toMatch(/max-width:\s*480px/);
    expect(column).toMatch(/margin:\s*0 auto/);
    expect(column).toMatch(/background:\s*transparent/);
    expect(column).toMatch(/border-radius:\s*0/);
    expect(column).toMatch(/box-shadow:\s*none/);
    expect(column).not.toMatch(/background:\s*#fff/);

    // The lilac gradient fills the window from body and cannot repeat
    // with a seam when the page scrolls (#583).
    expect(homeLayout).toMatch(/body:has\(\.home-active\.container:not\(\.game-active\)\) \{[^}]*linear-gradient\(160deg, #ede7fa, #ddd0f7 50%, #e4dcf7\)/);
    expect(homeLayout).toMatch(/background-repeat:\s*no-repeat/);
    expect(homeLayout).toMatch(/background-color:\s*#e4dcf7/);
    expect(homeLayout).toMatch(/html\.game-page:has\(\.home-active\.container:not\(\.game-active\)\) \{[^}]*height:\s*auto;[^}]*min-height:\s*100%/);
  });

  test('How to Play and Achievements share a full-width row that can wrap', () => {
    const actions = ruleBody('\n.home-actions {');
    expect(actions).toMatch(/display:\s*flex/);
    expect(actions).toMatch(/flex-wrap:\s*wrap/);
    expect(actions).toMatch(/gap:\s*10px/);
    expect(actions).toMatch(/width:\s*100%/);
    const button = ruleBody('.home-actions .home-menu-button {');
    expect(button).toMatch(/flex:\s*1 1 8\.5rem/);
    expect(button).toMatch(/min-width:\s*fit-content/);
  });

  test('restart stays a button and the description sits under the tagline', () => {
    expect(html).toMatch(/<button id="restartGameBtn" class="hidden">Start a new game<\/button>/);
    const dialogIndex = html.indexOf('id="howToPlayModal"');
    expect(html.slice(0, dialogIndex)).toContain('class="home-description"');
    expect(html.slice(dialogIndex)).not.toContain('class="home-description"');
    const restart = ruleBody('.home-active.container:not(.game-active) #restartGameBtn {');
    expect(restart).toMatch(/background:\s*transparent/);
    expect(restart).toMatch(/text-decoration:\s*underline/);
  });

  test('styles the home title, tagline and description', () => {
    expect(html).toMatch(/<p class="subtitle">Start your musical match-three adventure!<\/p>/);
    expect(html).not.toMatch(/<em\b[^>]*class="subtitle"/);
    expect(html).toMatch(/<p class="subtitle">[\s\S]*?<\/p>\s*<p class="home-description">/);

    const h1 = ruleBody('h1 {');
    expect(h1).toMatch(/font-size:\s*min\(8vw,\s*2\.75rem\)/);
    expect(h1).toMatch(/color:\s*var\(--color-primary-dark\)/);
    expect(ruleBody('.title-text {')).toMatch(/white-space:\s*nowrap/);

    const subtitle = ruleBody('.subtitle {');
    expect(subtitle).toMatch(/font-size:\s*1rem/);
    expect(subtitle).toMatch(/font-weight:\s*600/);
    expect(subtitle).toMatch(/color:\s*var\(--color-primary-dark\)/);

    const description = ruleBody('.home-description {');
    expect(description).toMatch(/font-size:\s*0\.9rem/);
    expect(description).toMatch(/font-style:\s*italic/);
    expect(description).toMatch(/color:\s*#4b4b63/i);
  });

  test('keeps stat pills and a visible focus ring', () => {
    expect(css).toMatch(/border-radius:\s*999px/);
    expect(css).toMatch(/#highestLevelDisplay\s*\{[^}]*background:\s*var\(--color-primary-soft\)/);
    const focus = ruleBody('.home-active.container:not(.game-active) button:focus-visible {');
    expect(focus).toMatch(/outline:\s*3px solid var\(--color-primary-dark\)/);
    expect(focus).toMatch(/outline-offset:\s*3px/);
  });

  test('shared button chrome does not paint every button with a gradient', () => {
    const shared = ruleBody('#playBtn,\n#restartGameBtn,\n#continueBtn {');
    expect(shared).not.toMatch(/linear-gradient/);
    expect(shared).not.toMatch(/background:/);
  });

  test('keeps the shared keyboard focus outline and consistent menu icon size', () => {
    expect(baseCss).toMatch(/button:focus-visible[\s\S]*outline:\s*3px solid var\(--color-primary\)/);
    const icons = ruleBody('\n.menu-icon {');
    expect(icons).toMatch(/font-size:\s*1\.3em/);
  });
  test('positions Leaderboard below the action grid', () => {
    const grid = html.match(/<div class="home-actions">([\s\S]*?)<\/div>\s*<button id="leaderboardBtn"/);
    expect(grid).not.toBeNull();
    expect(grid[1]).toContain('id="howToPlayBtn"');
    expect(grid[1]).toContain('id="achievementsBtn"');
    expect(grid[1]).not.toContain('leaderboardBtn');
    expect(ruleBody('\n.home-menu-button {')).toMatch(/width:\s*100%/);
    expect(css).toContain('grid-area: actions;');
    expect(css).toContain('"actions actions"');
    expect(css).toContain('"leaderboard leaderboard"');
    expect(css).not.toMatch(/#(?:howToPlayBtn|achievementsBtn)\s*\{\s*grid-area:/);

  });

  test('styles the Level timer label and dropdown to match the home buttons', () => {
    const setting = ruleBody('\n.timer-setting {');
    expect(setting).toMatch(/display:\s*flex/);
    expect(setting).toMatch(/flex-wrap:\s*wrap/);
    expect(setting).toMatch(/align-items:\s*center/);
    expect(setting).toMatch(/justify-content:\s*center/);

    const label = ruleBody('.timer-setting label {');
    expect(label).toMatch(/color:\s*var\(--color-primary-dark\)/);
    expect(label).toMatch(/font-weight:\s*600/);
    expect(label).not.toMatch(/margin-right:/);

    const select = ruleBody('.timer-setting select {');
    expect(select).toMatch(/appearance:\s*none/);
    expect(select).toMatch(/background-color:\s*#fff/);
    expect(select).toMatch(/border:\s*2px solid var\(--color-primary\)/);
    expect(select).toMatch(/border-radius:\s*12px/);
    expect(select).toMatch(/color:\s*var\(--color-primary-dark\)/);
    expect(select).toMatch(/font-weight:\s*600/);
    expect(select).toMatch(/min-height:\s*44px/);
    expect(select).toMatch(/max-width:\s*100%/);
    expect(select.indexOf('font-weight:')).toBeGreaterThan(select.indexOf('font:'));

    const primaryHex = baseCss.match(/--color-primary:\s*#([0-9a-fA-F]{6})/)[1];
    expect(select).toMatch(new RegExp(`background-image:\\s*url\\("data:image/svg\\+xml,[^"]*%23${primaryHex}[^"]*"\\)`));
    expect(select).toMatch(/background-repeat:\s*no-repeat/);
    const rightOffset = Number(select.match(/background-position:\s*right\s+(\d+)px\s+center/)[1]);
    const iconWidth = Number(select.match(/background-size:\s*(\d+)px/)[1]);
    const paddingRight = Number(select.match(/padding:\s*\d+px\s+(\d+)px\s+\d+px\s+\d+px/)[1]);
    expect(paddingRight).toBeGreaterThan(rightOffset + iconWidth);

    expect(css).toMatch(/\.home-active\.container:not\(\.game-active\) \.timer-setting select:focus-visible,\n\.home-active\.container:not\(\.game-active\) button:focus-visible \{/);
  });
});
