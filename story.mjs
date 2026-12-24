// Add, replace or remove one story, then rebuild the site.
//   node story.mjs new-story.json      adds it at the top, or replaces the story with the same id
//   node story.mjs --remove some-id    removes it
import { readFileSync, writeFileSync } from 'node:fs';
const [a, b] = process.argv.slice(2), before = readFileSync('stories.json', 'utf8');
let S = JSON.parse(before);
if (a === '--remove') {
  if (!S.some(s => s.id === b)) throw new Error(`No story with the id "${b}"`);
  S = S.filter(s => s.id !== b);
} else {
  const n = JSON.parse(readFileSync(a, 'utf8')), i = S.findIndex(s => s.id === n.id);
  if (i < 0) S.unshift(n); else S[i] = n;
}
writeFileSync('stories.json', '[\n' + S.map(s => JSON.stringify(s)).join(',\n') + '\n]\n');
try { await import('./build.mjs'); } catch (e) { writeFileSync('stories.json', before); console.error('Nothing changed. ' + e.message); process.exit(1); }
