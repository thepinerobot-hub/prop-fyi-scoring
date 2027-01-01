/**
 * This folder is public, and it stands on its own. These tests hold it to that: nothing is imported
 * from outside, no file points to somebody's computer or mailbox, and the version in `package.json`
 * is the version of the method.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { METHOD } from '../src/index.ts';

const root = new URL('../', import.meta.url);

/** Every file of the folder, by its path from the top. */
const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) =>
    `${entry.parentPath}/${entry.name}`.replaceAll('//', '/').slice(root.pathname.length),
  )
  .filter((path) => !path.startsWith('node_modules/'));

/** The text of a file. */
const textOf = (path: string): string => readFileSync(new URL(path, root), 'utf8');

test('the sums import nothing from outside their folder', () => {
  const sources = files.filter((path) => path.startsWith('src/'));
  expect(sources.length).toBeGreaterThan(10);
  for (const path of sources) {
    for (const [, from] of textOf(path).matchAll(/\bfrom '([^']+)'/g)) {
      expect(from, path).toMatch(/^\.\/[a-z-]+\.ts$/);
    }
  }
});

test('no file names a computer, a mailbox or another package of the site', () => {
  // Written in two halves, so that this file does not hold what it looks for.
  const unwanted = [
    new RegExp(['/Us', 'ers/|/ho', 'me/'].join('')),
    new RegExp(['@pr', 'op/'].join('')),
    /[\w.+-]+@[\w-]+\.[a-z]{2,}/i,
  ];
  for (const path of files) {
    for (const pattern of unwanted) expect(textOf(path), path).not.toMatch(pattern);
  }
});

test('the version of the package is the version of the method, and it has an entry of its own', () => {
  const { version } = JSON.parse(textOf('package.json')) as { version: string };
  expect(version.startsWith(`${METHOD.version}.`)).toBe(true);
  expect(textOf('CHANGELOG.md')).toMatch(
    new RegExp(`^## ${version.replaceAll('.', '\\.')}\\b`, 'm'),
  );
  expect(textOf('METHOD.md')).toContain(`## Version ${METHOD.version}`);
});
