// Static hosts like GitHub Pages serve 404.html for unknown paths. Copying the
// app shell there lets deep links such as /calendar load the app directly.
import { copyFile } from 'node:fs/promises';
await copyFile('dist/index.html', 'dist/404.html');
