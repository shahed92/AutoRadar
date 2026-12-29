// Turns the normal web build (dist/) into two files that also work when hosted
// inside a folder instead of at the root of a website. Output: preview/
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

rmSync('preview', { recursive: true, force: true });
mkdirSync('preview');

let html = readFileSync('dist/index.html', 'utf8');
const tags = [...html.matchAll(/<script src="\/([^"]+)"[^>]*><\/script>/g)];
if (tags.length === 0) throw new Error('No app script found in dist/index.html');

// Join the scripts in order, and put the pictures and lettering inside the script itself.
const app = tags
  .map((tag) => readFileSync(`dist/${tag[1]}`, 'utf8'))
  .join('\n;\n')
  .replace(/"\/(assets\/[^"]+\.(png|webp|ttf))"/g, (_, path, type) =>
    JSON.stringify(
      `data:${type === 'ttf' ? 'font' : 'image'}/${type};base64,${readFileSync(`dist/${path}`, 'base64')}`,
    ),
  );
writeFileSync('preview/app.js', app);

for (const tag of tags) html = html.replace(tag[0], '');

// Work out the script address first, then tell the app it is at "/".
const loader = `<script>{
  const script = document.createElement('script');
  script.src = new URL('app.js', document.baseURI).href;
  try { history.replaceState(null, '', '/'); } catch {}
  document.body.append(script);
}</script>`;
const search =
  '<meta name="claude:search" content="Clickable preview of AutoRadar, a traffic violation reminder app. Sign in with a pretend code, see vehicles as license plates, open a plate to see its violations, and add or remove a vehicle. All data is made up.">';

writeFileSync(
  'preview/index.html',
  html
    .replace(/<link rel="icon"[^>]*>/, '')
    .replace('</title>', () => `</title>${search}`)
    .replace('</body>', () => `${loader}</body>`),
);
