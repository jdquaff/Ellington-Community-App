// Writes a copy of the app shell for every route so static hosts answer deep
// links such as /calendar with HTTP 200 instead of 404. GitHub Pages serves
// /calendar from calendar.html without a redirect. Each copy gets its own
// <title>, description and link-preview (Open Graph) tags.
//
// 404.html stays a plain copy of the shell, so unknown paths still load the app
// and show its "Page not found" view.
//
// SITE_URL (e.g. https://jdquaff.github.io/EllingtonHub/) makes og:image and
// og:url absolute, which link previews need. Without it the tags use paths
// relative to the site root.
import { copyFile, readFile, writeFile } from 'node:fs/promises';

const ROUTES = JSON.parse(await readFile(new URL('../src/routes.json', import.meta.url), 'utf8'));
const APP_NAME = 'EllingtonHub';
const IMAGE = 'icons/icon-512.png';

const base = process.env.BASE_PATH ?? '/';
const site = process.env.SITE_URL ? process.env.SITE_URL.replace(/\/?$/, '/') : null;
const abs = (path) => (site ? new URL(path, site).toString() : `${base}${path}`);

const shell = await readFile('dist/index.html', 'utf8');
await copyFile('dist/index.html', 'dist/404.html');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

function page({ title, description, path }) {
  const tags = [
    ['og:type', 'website'],
    ['og:site_name', APP_NAME],
    ['og:title', title],
    ['og:description', description],
    ['og:image', abs(IMAGE)],
    ['og:image:width', '512'],
    ['og:image:height', '512'],
    ...(site ? [['og:url', abs(path)]] : []),
  ]
    .map(([property, content]) => `    <meta property="${property}" content="${esc(content)}" />`)
    .concat(`    <meta name="twitter:card" content="summary" />`)
    .join('\n');
  return shell
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${esc(description)}" />`)
    .replace(/\s*<\/head>/, `\n${tags}\n  </head>`);
}

// Home keeps the title and description written in index.html.
const homeTitle = unesc(shell.match(/<title>([^<]*)<\/title>/)[1]);
const homeDescription = unesc(shell.match(/<meta name="description" content="([^"]*)"/)[1]);
await writeFile('dist/index.html', page({ title: homeTitle, description: homeDescription, path: '' }));

for (const [route, { title, description }] of Object.entries(ROUTES)) {
  const name = route.replace(/^\//, '');
  await writeFile(`dist/${name}.html`, page({ title: `${title} · ${APP_NAME}`, description, path: name }));
}
console.log(`Wrote ${Object.keys(ROUTES).length} route pages and 404.html`);
