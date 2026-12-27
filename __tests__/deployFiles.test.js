import fs from 'fs';
import path from 'path';

// The live site only gets what the "cp -r ... _site/" line of the deploy workflow names. These tests fail when
// the game uses a file that line leaves out, which nobody would notice locally.
const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const copyLine = read('.github/workflows/deploy-pages.yml').match(/^\s*cp -r (.+) _site\/\s*$/m);
const published = copyLine ? copyLine[1].trim().split(/\s+/) : [];
const pages = fs.readdirSync(root).filter((file) => file.endsWith('.html'));

// Compares the name with the folder's own list, because "Images/a.png" also exists on Windows and macOS
// when the folder is called "images", but not on the live site.
function exists(file) {
  return file.split('/').every((name, i, parts) => {
    const folder = path.join(root, ...parts.slice(0, i));
    return fs.existsSync(folder) && fs.readdirSync(folder).includes(name);
  });
}

function findProblems(files) {
  return files.flatMap((file) => {
    if (!exists(file)) {return `${file} does not exist`;}
    return published.includes(file.split('/')[0]) ? [] : `${file} is not published`;
  });
}

// The files of this repo that a page loads or links to, without full addresses, mailto: and # links.
function getLocalFiles(page) {
  const doc = new DOMParser().parseFromString(read(page), 'text/html');
  return Array.from(doc.querySelectorAll('[href], [src]'), (el) => el.getAttribute('href') ?? el.getAttribute('src'))
    .filter((link) => !/^([a-z][a-z\d+.-]*:|\/\/|#)/i.test(link))
    .map((link) => link.replace(/[?#].*$/, '').replace(/^(\/Musical-Match-Saga\/|\.\/)/, '') || 'index.html');
}

describe('files published by the deploy workflow', () => {
  test('the workflow has a list of files to publish, and each one exists', () => {
    expect(published).not.toEqual([]);
    expect(published.filter((file) => !exists(file))).toEqual([]);
  });

  test.each(pages)('%s and every local file it uses is published', (page) => {
    const files = getLocalFiles(page);
    expect(files).not.toEqual([]);
    expect(findProblems([page, ...files])).toEqual([]);
  });

  test('every icon in manifest.json is published', () => {
    const icons = JSON.parse(read('manifest.json')).icons.map(({ src }) => src);
    expect(icons).not.toEqual([]);
    expect(findProblems(icons)).toEqual([]);
  });
});
