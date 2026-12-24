// Filters, search, quiz and share buttons. The stories themselves are plain HTML, so the site reads fine without this file.
const $ = id => document.getElementById(id);
const list = [...document.querySelectorAll('#list .story')];
let kind = '', shown = 8;

function show() {
  const q = $('find').value.trim().toLowerCase();
  const match = list.filter(s => (!kind || s.dataset.kind === kind) && (!q || s.textContent.toLowerCase().includes(q)));
  list.forEach(s => { s.hidden = true; });
  match.slice(0, shown).forEach(s => { s.hidden = false; });
  $('none').hidden = match.length > 0;
  $('more').hidden = match.length <= shown;
}
if (list.length) {
  $('find').addEventListener('input', show);
  $('more').addEventListener('click', () => { shown += 8; show(); });
  document.querySelectorAll('.tools button').forEach((b, i, all) => b.addEventListener('click', () => {
    kind = b.dataset.k;
    all.forEach(x => x.setAttribute('aria-pressed', x === b));
    show();
  }));
  show();
}

let right = 0, done = 0;
$('qs')?.addEventListener('click', ev => {
  const b = ev.target.closest('button');
  if (!b) return;
  if (b.dataset.a === '1') right++; else b.classList.add('no');
  done++;
  b.parentNode.querySelectorAll('button').forEach(x => { x.disabled = true; if (x.dataset.a === '1') x.classList.add('ok'); });
  const n = $('qs').children.length;
  $('score').textContent = done < n ? `${right} right so far, ${n - done} to go`
    : n === 1 ? (right ? 'Correct' : 'Not this time') : `You got ${right} of ${n}`;
});

document.addEventListener('click', async ev => {
  const b = ev.target.closest('[data-share]');
  if (!b) return;
  const url = new URL(b.dataset.share, location.href).href, label = b.textContent;
  try {
    if (navigator.share) return await navigator.share({ title: b.dataset.title, url });
    await navigator.clipboard.writeText(url);
    b.textContent = 'Link copied';
  } catch (e) { if (e.name === 'AbortError') return; b.textContent = 'Could not copy'; }
  setTimeout(() => { b.textContent = label; }, 2000);
});
