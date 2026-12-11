// Generates the app icon (concept A, "split placard") from SVG.
// Run from the repo root:  node mobile/assets/icon-source/generate.cjs <path-to-sharp> .
//   e.g. <path-to-sharp> = node_modules/.pnpm/sharp@<version>/node_modules/sharp
const fs = require('fs');
const path = require('path');
const sharp = require(path.resolve(process.argv[2]));
const ROOT = path.resolve(process.argv[3]);

const ASSETS = path.join(ROOT, 'mobile', 'assets');
const SRC = path.join(ASSETS, 'icon-source');
const STORE = path.join(ROOT, 'docs', 'store');
fs.mkdirSync(SRC, { recursive: true });
fs.mkdirSync(STORE, { recursive: true });

const NAVY = '#102A43';
const NAVY_DARK = '#0A1D2F';
const NAVY_LIGHT = '#17426E';
const TEAL = '#4CC9C0';
const WHITE = '#FFFFFF';

// Adaptive launcher foreground scale (keeps the mark well inside the 66dp safe zone).
const LAUNCHER_SCALE = 0.8;
// Full-bleed square icons: legacy launcher icon.png and the Play Store 512 icon.
const LEGACY_SCALE = 1.1;
const STORE_SCALE = 1.3;

function diamond(cx, cy, halfDiag, rx, attrs) {
  const side = (halfDiag * 2) / Math.SQRT2;
  return `<rect x="${cx - side / 2}" y="${cy - side / 2}" width="${side}" height="${side}" rx="${rx}" transform="rotate(45 ${cx} ${cy})" ${attrs}/>`;
}

const svg = (inner) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${inner}</svg>`;
const scaled = (k, inner) => `<g transform="translate(512 512) scale(${k}) translate(-512 -512)">${inner}</g>`;

const background = `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${NAVY_LIGHT}"/><stop offset="1" stop-color="${NAVY_DARK}"/></linearGradient></defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>`;

// The mark: a DG placard diamond split by a vertical segregation gap, white | teal.
const mark = `<defs>
    <clipPath id="dia">${diamond(512, 512, 318, 50, '')}</clipPath>
    <mask id="gap" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
      <rect width="1024" height="1024" fill="#fff"/>
      <rect x="493" y="0" width="38" height="1024" fill="#000"/>
    </mask></defs>
  <g mask="url(#gap)">
    <g clip-path="url(#dia)">
      <rect x="0" y="0" width="512" height="1024" fill="${WHITE}"/>
      <rect x="512" y="0" width="512" height="1024" fill="${TEAL}"/>
    </g>
    ${diamond(512, 512, 262, 34, `fill="none" stroke="${NAVY}" stroke-width="14"`)}
  </g>`;

// Monochrome (Android 13 themed icons use alpha only): solid placard with the
// gap and the inner border cut out, so the silhouette keeps the same read.
const monoMark = `<defs>
    <mask id="cut" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
      <rect width="1024" height="1024" fill="#000"/>
      ${diamond(512, 512, 318, 50, 'fill="#fff"')}
      <rect x="493" y="0" width="38" height="1024" fill="#000"/>
      ${diamond(512, 512, 262, 34, 'fill="none" stroke="#000" stroke-width="18"')}
    </mask></defs>
  <rect width="1024" height="1024" fill="${WHITE}" mask="url(#cut)"/>`;

const files = {
  foreground: svg(scaled(LAUNCHER_SCALE, mark)),
  background: svg(background),
  monochrome: svg(scaled(LAUNCHER_SCALE, monoMark)),
  legacy: svg(background + scaled(LEGACY_SCALE, mark)),
  store: svg(background + scaled(STORE_SCALE, mark)),
};

(async () => {
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(SRC, `${name}.svg`), content + '\n');
  }
  const render = (s) => sharp(Buffer.from(s));
  await render(files.foreground).png().toFile(path.join(ASSETS, 'android-icon-foreground.png'));
  await render(files.background).png().toFile(path.join(ASSETS, 'android-icon-background.png'));
  await render(files.monochrome).png().toFile(path.join(ASSETS, 'android-icon-monochrome.png'));
  // icon.png must be opaque (iOS rejects alpha); flatten onto navy.
  await render(files.legacy).flatten({ background: NAVY }).png().toFile(path.join(ASSETS, 'icon.png'));
  await render(files.store).flatten({ background: NAVY }).resize(512, 512).png().toFile(path.join(STORE, 'play-icon-512.png'));
  console.log('done');
})();
