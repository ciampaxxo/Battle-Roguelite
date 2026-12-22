// Disegna le icone dell'app: una Poké Ball aperta con la scritta "Roguelite" nel mezzo. Il bottone sta sulla metà rossa, nella bianca c'è l'incavo. Uso: node tools/icone.mjs
import fs from 'fs';
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
const FONT = fs.readFileSync('img/font/barlow-condensed-latin-700-normal.woff2').toString('base64');
const SCURO = '#111a22', R = 148, SU = 206, GIU = 322;      // raggio e altezza dei bordi delle due metà
/** scala: quanto è grande il disegno; angoli: raggio degli angoli dello sfondo (0 = quadrato pieno, li taglia il telefono). */
const disegno = (scala, angoli) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <radialGradient id="luce" cx="50%" cy="52%" r="50%"><stop offset="0" stop-color="#ffd04a" stop-opacity=".75"/><stop offset=".45" stop-color="#ffb52e" stop-opacity=".28"/><stop offset="1" stop-color="#ffb52e" stop-opacity="0"/></radialGradient>
    <linearGradient id="dentro" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffe9a6"/><stop offset="1" stop-color="#e79a1c"/></linearGradient>
    <linearGradient id="fondo" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${GIU - 30}" y2="${GIU + 44}"><stop offset="0" stop-color="#ffe9a6"/><stop offset="1" stop-color="#e08f14"/></linearGradient>
  </defs>
  <rect width="512" height="512" rx="${angoli}" fill="#18212b"/>
  <g transform="translate(256 256) scale(${scala}) translate(-256 -256)">
    <circle cx="256" cy="264" r="256" fill="url(#luce)"/>
    <g stroke="${SCURO}" stroke-width="20" stroke-linejoin="round">
      <path d="M${256 - R} ${SU}A${R} ${R} 0 0 1 ${256 + R} ${SU}A${R} 30 0 0 1 ${256 - R} ${SU}Z" fill="#c62a3d"/>
      <ellipse cx="256" cy="${SU}" rx="${R}" ry="30" fill="url(#dentro)"/>
      <path d="M${256 - R} ${GIU}A${R} ${R} 0 0 0 ${256 + R} ${GIU}A${R} 30 0 0 0 ${256 - R} ${GIU}Z" fill="#fff"/>
      <ellipse cx="256" cy="${GIU}" rx="${R}" ry="30"/><ellipse cx="256" cy="${GIU + 22}" rx="42" ry="30"/>
      <g stroke="none" fill="url(#fondo)"><ellipse cx="256" cy="${GIU}" rx="${R - 10}" ry="20"/><ellipse cx="256" cy="${GIU + 22}" rx="32" ry="20"/></g>
      <circle cx="256" cy="${SU - 34}" r="36" fill="#fff"/>
    </g>
    <circle cx="256" cy="${SU - 34}" r="17" fill="none" stroke="#c5ccd2" stroke-width="5"/>
    <path d="M50 220h30v34H50zM282 236h32v36h-32zM436 236h32v36h-32z" fill="${SCURO}"/>
    <text x="256" y="303" text-anchor="middle" textLength="440" lengthAdjust="spacingAndGlyphs" font-family="Titolo" font-size="138" fill="#fff" stroke="${SCURO}" stroke-width="33" stroke-linejoin="round" paint-order="stroke">Roguelite</text>
  </g></svg>`;
const b = await chromium.launch();
for (const [nome, lato, scala, angoli] of [['icon-512', 512, 1, 112], ['icon-192', 192, 1, 112], ['icon-maskable', 512, .8, 0], ['apple-touch-icon', 180, .94, 0]]) {
  const p = await b.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: lato / 512 });
  await p.setContent(`<style>@font-face{font-family:Titolo;src:url(data:font/woff2;base64,${FONT})}body{margin:0;background:none}svg{display:block}</style>${disegno(scala, angoli)}`);
  await p.evaluate(() => document.fonts.load('138px Titolo', 'Roguelite'));
  await p.screenshot({ path: `${process.argv[2] || '.'}/${nome}.png`, omitBackground: true, clip: { x: 0, y: 0, width: 512, height: 512 } });
}
await b.close();
