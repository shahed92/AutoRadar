// Last touches to the web build (dist/) before it goes online.
import { readFileSync, writeFileSync } from 'node:fs';

const base = process.env.WEB_BASE_URL ?? '';
const html = readFileSync('dist/index.html', 'utf8');
if (!html.includes('</head>')) throw new Error('No </head> found in dist/index.html');

// The logo to use when someone adds the site to a phone's home screen:
// the first line is for iPhones, the second for Android. The files are in public/.
const page = html.replace(
  '</head>',
  `<link rel="apple-touch-icon" sizes="180x180" href="${base}/apple-touch-icon.png"/>
  <link rel="manifest" href="${base}/manifest.json"/></head>`,
);
writeFileSync('dist/index.html', page);
// GitHub shows 404.html for addresses it does not know, so the app can open them itself.
writeFileSync('dist/404.html', page);
