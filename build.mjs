// Turns stories.json into the finished website in docs/. Run: node build.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync } from 'node:fs';
const C = JSON.parse(readFileSync('config.json', 'utf8')), S = JSON.parse(readFileSync('stories.json', 'utf8'));
const e = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const head = s => e(s).replace(/(\d)[–-](?=\d)/g, '$1\u2060–\u2060');
const num = s => parseFloat(String(s).replace(/[^\d.]/g, '')) || 0;
const day = d => new Date(d + 'T12:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const site = C.url.replace(/\/$/, '');

// Stop before building anything if a story is broken.
const ids = new Set();
for (const s of S) {
  const bad = m => { throw new Error(`Story "${s.id || s.title}": ${m}`); };
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s.id || '')) bad('id must be lowercase words joined by hyphens');
  if (ids.has(s.id)) bad('this id is used twice'); ids.add(s.id);
  if (!s.title || !s.dek || !s.points?.length) bad('needs a title, a summary and key points');
  if (!/^\d{4}-\d\d-\d\d$/.test(s.date || '')) bad('date must look like 2026-12-31');
  if (!['news', 'explainer'].includes(s.kind)) bad('kind must be news or explainer');
  if (!s.src?.length || s.src.some(x => !/^https:\/\//.test(x[1]))) bad('needs at least one source, each starting with https://');
  if (s.video && !/^https:\/\//.test(s.video)) bad('the video link must start with https://');
  if (s.q && s.opts.filter(o => o[0] === '*').length !== 1) bad('the quiz needs exactly one right answer, marked with *');
}

function seats(g) {
  const yes = num(g.rows[0]?.[1]), no = num(g.rows[1]?.[1]), n = Math.min(yes + no, 600) || 1;
  const R = [...Array(8)].map((_, i) => 156 + i * 21.5), sum = R.reduce((a, b) => a + b);
  let left = n; const pts = [];
  R.forEach((r, i) => { const k = i === 7 ? left : Math.round(n * r / sum); left -= k; for (let j = 0; j < k; j++) { const a = Math.PI * (k > 1 ? j / (k - 1) : .5); pts.push([a, 320 - r * Math.cos(a), 326 - r * Math.sin(a)]); } });
  pts.sort((a, b) => a[0] - b[0]);
  const dots = pts.map((p, i) => `<circle cx="${p[1].toFixed(1)}" cy="${p[2].toFixed(1)}" r="6.6" ${i < yes ? 'fill="#fff"' : 'fill="none" stroke="#fff" stroke-width="2"'}/>`).join('');
  let pins = '', chip = '';
  if (g.art === 'chip') {
    for (let i = 0; i < 8; i++) pins += `<path d="M${247 + i * 21} 212v-14M${247 + i * 21} 324v12"/>`;
    for (let i = 0; i < 5; i++) pins += `<path d="M232 ${228 + i * 20}h-14M408 ${228 + i * 20}h14"/>`;
    chip = `<g stroke="#ffd9d6" stroke-width="6">${pins}</g><rect x="230" y="210" width="180" height="116" rx="6" fill="#120304"/><path d="M230 326V216a6 6 0 0 1 6-6h168l-10 10H240v96z" fill="#4a1a1e"/><rect x="240" y="220" width="160" height="96" fill="#1f0709"/>`;
  }
  return `<svg viewBox="0 0 640 340" role="img" aria-label="${yes} yes votes, ${no} no votes">${dots}${chip}<text x="320" y="${chip ? 290 : 320}" text-anchor="middle" fill="#fff" font-family="Anton,Impact,sans-serif" font-size="${chip ? 58 : 84}">${yes}–${no}</text></svg>`;
}
function graphic(g) {
  const r = g.rows, mx = Math.max(1, ...r.map(x => num(x[1])));
  const b = g.type === 'seats' ? seats(g)
    : g.type === 'steps' ? `<ol class="steps">${r.map(x => `<li>${e(x[0])}</li>`).join('')}</ol>`
    : g.type === 'bars' ? `<div class="bars">${r.map((x, i) => `<div class="${i === g.hi ? 'hi' : ''}"><span>${e(x[0])}</span><b>${e(x[1])}</b><i style="width:${(num(x[1]) / mx * 100).toFixed(1)}%"></i></div>`).join('')}</div>`
    : `<div class="big num">${e(r[0]?.[0])}</div>`;
  return `<figure>${b}${g.cap ? `<figcaption>${e(g.cap)}</figcaption>` : ''}</figure>`;
}
const points = s => `<ul>${s.points.map(p => `<li>${e(p)}</li>`).join('')}</ul>${s.fix ? `<p class="fix"><b>Correction:</b> ${e(s.fix)}</p>` : ''}<p class="src">Sources: ${s.src.map(x => `<a href="${e(x[1])}">${e(x[0])}</a>`).join(', ')}</p>`;
const meta = s => `${s.kind === 'news' ? 'News' : 'Explainer'}, checked ${day(s.date)}`;
const video = s => s.video ? `<a class="btn" href="${e(s.video)}">Watch the video</a>` : '';
const share = (s, to) => `<button type="button" data-share="${to}" data-title="${e(s.title)}">Share</button>`;
const quiz = Q => `<div id="qs">${Q.map(s => `<div><h3>${e(s.q)}</h3>${s.opts.map(o => `<button type="button" data-a="${o[0] === '*' ? 1 : 0}">${e(o.replace(/^\*/, ''))}</button>`).join('')}</div>`).join('')}</div><p class="big" id="score" role="status"></p>`;
const follow = `<section class="band follow"><div><h2>Get the next one</h2><p>A new story every day, in about 30 seconds.</p></div><a class="btn" href="${C.tiktok}">Follow ${C.handle}</a></section>`;

function page({ title, desc, path, base, body, article }) {
  const abs = site ? `<link rel="canonical" href="${site}/${path}"><meta property="og:url" content="${site}/${path}"><meta property="og:image" content="${site}/share.png"><meta name="twitter:card" content="summary_large_image">` : '';
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(title)}</title><meta name="description" content="${e(desc)}">
<meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(desc)}"><meta property="og:type" content="${article ? 'article' : 'website'}"><meta property="og:site_name" content="${e(C.name)}">${abs}
<link rel="icon" href="${base}icon.svg"><link rel="stylesheet" href="${base}style.css"></head>
<body><header class="band top"><a class="big" href="${base || './'}">${e(C.name)}</a><nav aria-label="Main"><a href="${base}#stories">Stories</a><a href="${base}#quiz">Quiz</a><a href="${base}#rules">Our rules</a></nav><a class="btn" href="${C.tiktok}">Follow on TikTok</a></header>
${body}
<footer class="band"><p>Spotted a mistake or want a topic covered? Leave a comment on TikTok.</p><a class="btn" href="${C.tiktok}">${C.handle}</a></footer>
<script type="module" src="${base}app.js"></script></body></html>
`;
}

const top = S[0], url = s => `s/${s.id}/`;
const row = s => { const t = s === top; return `<article class="story ${s.kind}" data-kind="${s.kind}" id="${s.id}">${t ? '' : graphic(s.g)}<div><p class="meta">${meta(s)}</p><h3><a href="${url(s)}">${head(s.title)}</a></h3><p class="dek">${e(s.dek)}</p>${t ? '</div><div>' : ''}${points(s)}<div class="links">${video(s)}${share(s, url(s))}</div></div></article>`; };
const home = `<section class="band lead" aria-label="Top story"><h1>${head(top.title)}</h1>${graphic(top.g)}<div class="txt"><p>${e(top.dek)}</p><div class="row"><a class="btn" href="${url(top)}">Read it in 30 seconds</a>${video(top)}</div></div></section>
<main><section class="band" id="stories"><h2>The 30-second reads</h2><div class="tools"><button type="button" data-k="" aria-pressed="true">All</button><button type="button" data-k="news" aria-pressed="false">News</button><button type="button" data-k="explainer" aria-pressed="false">Explainers</button><input id="find" type="search" placeholder="Search stories" aria-label="Search stories"></div>
<div id="list">${S.map(row).join('\n')}</div><p id="none" hidden>No story matches that. Try another word.</p><button id="more" type="button" hidden>Show older stories</button></section>
<section class="band" id="quiz"><h2>Did you catch it?</h2><p>One question from each of the latest stories.</p>${quiz(S.filter(s => s.q).slice(0, 5))}</section>${follow}
<section class="band" id="rules"><h2>How a story gets on here</h2><div>
<section><h3>It shows its sources</h3><p>Every story links to where its facts came from, so you can read further than a short video allows.</p></section>
<section><h3>It says when it was checked</h3><p>Numbers move. The date on a story tells you when its facts were last looked at.</p></section>
<section><h3>It gives each side its say</h3><p>When people disagree, the story says who argues what and leaves the verdict to you.</p></section>
<section><h3>It is open about AI</h3><p>Stories are researched and written with help from AI, using the sources they link to. If one is wrong, the correction appears on it.</p></section></div></section></main>`;
const single = s => `<section class="band lead"><h1>${head(s.title)}</h1>${graphic(s.g)}<div class="txt"><p>${e(s.dek)}</p><div class="row">${share(s, './')}${video(s)}</div></div></section>
<main><section class="band page"><div><h2>What to know</h2>${points(s)}<p class="meta">${meta(s)}</p></div><div class="next"><h2>Read next</h2>${S.filter(x => x !== s).slice(0, 4).map(x => `<a href="../${x.id}/">${head(x.title)}</a>`).join('')}</div></section>
${s.q ? `<section class="band" id="quiz"><h2>Did you catch it?</h2>${quiz([s])}</section>` : ''}${follow}</main>`;

rmSync('docs', { recursive: true, force: true });
mkdirSync('docs', { recursive: true });
cpSync('src/fonts', 'docs/fonts', { recursive: true });
for (const f of ['style.css', 'app.js', 'icon.svg', 'share.png']) cpSync('src/' + f, 'docs/' + f);
writeFileSync('docs/.nojekyll', '');
writeFileSync('docs/index.html', page({ title: C.name, desc: 'U.S. news and how government works, in 30-second reads with sources.', path: '', base: '', body: home }));
for (const s of S) { mkdirSync('docs/' + url(s), { recursive: true }); writeFileSync(`docs/${url(s)}index.html`, page({ title: `${s.title} | ${C.name}`, desc: s.dek, path: url(s), base: '../../', body: single(s), article: true })); }
if (site) {
  writeFileSync('docs/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', ...S.map(url)].map(p => `<url><loc>${site}/${p}</loc></url>`).join('')}</urlset>\n`);
  writeFileSync('docs/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
  const host = new URL(site).host;
  if (!host.endsWith('github.io')) writeFileSync('docs/CNAME', host + '\n');
}
console.log(`Built ${S.length} stories into docs/`);
