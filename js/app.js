import { progressStore } from './progress.js';
import { parse } from './parse.js';
import { ROOT, el, icon, inline, prose } from './dom.js';
import { render } from './visuals.js';

const $ = s => document.querySelector(s);
const main = $('#main');
const LEVELS = document.body.dataset.rooms ? ['Not started', 'Started', 'Solved'] : ['Not started', 'Learning', 'I can explain it'];

$('.skip').addEventListener('click', e => {
  e.preventDefault();
  main.focus({ preventScroll: true });
  scrollTo(0, 0);
});

// ---------- data and progress ----------
let MAP, BRANCHES, STAGES, ORDER, overview, room, branchOf, byId, core;
let topics = [];

const store = progressStore(toast);
const { level, set: setLevel } = store;
addEventListener('storage', event => {
  if (event.key !== store.key && event.key !== null) return;
  store.refresh();
  // Keep an open exercise intact while another tab saves progress.
  if (main.matches('.map, .path, .academy:not(.training)')) route();
});
const nextUp = () => core.find(t => level(t.id) < 2);
const named = t => t.stage ? `${core.indexOf(t) + 1}. ${t.title}` : t.title;

function toast(text) {
  const t = $('#toast');
  t.textContent = text;
  t.className = 'show';
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.className = ''; }, 4500);
}

// ---------- map ----------
const view = { zoom: null, coreOnly: false, closed: null, x: null, y: null };
const isWide = () => innerWidth >= 900;

function mapPage() {
  const wide = isWide();
  if (!view.closed) view.closed = new Set(wide ? [] : BRANCHES.map(b => b.id).filter(id => id !== nextUp()?.branch));
  const world = el('div', { class: 'world' + (wide ? '' : ' narrow') });
  const canvas = el('div', { class: 'canvas', tabindex: '-1' }, world);
  const size = drawMap(world, wide);
  const goal = nextUp(), done = core.filter(t => level(t.id) === 2).length;
  const zoomTo = z => {
    const old = view.zoom, cx = canvas.scrollLeft + canvas.clientWidth / 2, cy = canvas.scrollTop + canvas.clientHeight / 2;
    view.zoom = Math.max(.3, Math.min(2, z));
    world.style.zoom = view.zoom;
    canvas.scrollTo(cx * view.zoom / old - canvas.clientWidth / 2, cy * view.zoom / old - canvas.clientHeight / 2);
  };
  const tool = (name, label, fn) => el('button', { class: 'round', 'aria-label': label, title: label, html: icon(name), onclick: fn });
  const bar = el('div', { class: 'mapbar' },
    wide && tool('minus', 'Zoom out', () => zoomTo(view.zoom / 1.2)),
    wide && tool('plus', 'Zoom in', () => zoomTo(view.zoom * 1.2)),
    wide && tool('maximize', 'Fit the whole map', () => zoomTo(Math.min(canvas.clientWidth / size.w, canvas.clientHeight / size.h))),
    core.length < topics.length && el('button', { class: 'pill', 'aria-pressed': String(view.coreOnly), onclick: () => { view.coreOnly = !view.coreOnly; keep(); route(); } }, 'Core path only'),
    el('button', { class: 'pill', onclick: () => { view.closed = new Set(view.closed.size ? [] : BRANCHES.map(b => b.id)); view.y = null; route(); } }, view.closed.size ? 'Open all' : 'Close all'));
  const next = goal
    ? el('a', { class: 'next', href: '#/t/' + goal.id }, el('small', {}, done ? `${done} of ${core.length} on the core path. Next:` : 'Start here:'), el('b', { html: named(goal) + icon('arrow-right') }))
    : el('a', { class: 'next', href: '#/path' }, el('small', {}, 'Core path complete'), el('b', { html: (core.length === topics.length ? 'Review the path' : 'Now go deeper') + icon('arrow-right') }));
  const keep = () => { view.x = canvas.scrollLeft; view.y = canvas.scrollTop; };
  canvas.addEventListener('scroll', keep, { passive: true });
  canvas.addEventListener('wheel', e => { if (e.ctrlKey && wide) { e.preventDefault(); zoomTo(view.zoom * Math.exp(-e.deltaY / 120)); } }, { passive: false });
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button || e.target.closest('a,button')) return;
    const from = [e.clientX + canvas.scrollLeft, e.clientY + canvas.scrollTop];
    const move = m => canvas.scrollTo(from[0] - m.clientX, from[1] - m.clientY);
    canvas.classList.add('drag');
    addEventListener('pointermove', move);
    addEventListener('pointerup', () => { removeEventListener('pointermove', move); canvas.classList.remove('drag'); }, { once: true });
  });
  main.className = 'map';
  main.replaceChildren(canvas, bar, next);
  view.zoom = wide ? view.zoom || Math.min(1.15, Math.max(.75, canvas.clientWidth / (size.w + 48))) : 1;
  world.style.zoom = view.zoom;
  const start = view.y == null && world.querySelector('.goal');
  if (start) start.scrollIntoView({ block: 'center', inline: wide ? 'center' : 'nearest' });
  else if (view.y == null) canvas.scrollTo((size.w * view.zoom - canvas.clientWidth) / 2, wide ? size.rootY * view.zoom - canvas.clientHeight / 2 : 0);
  else canvas.scrollTo(view.x, view.y);
}

const otherMap = m => el('a', { class: 'pill other', href: m.href, html: m.name + icon('arrow-right') });

// Places branches and topics, then draws the curves. Wide screens get a two-sided map, phones a one-sided tree.
function drawMap(world, wide) {
  const listed = b => topics.filter(t => t.branch === b.id && (!view.coreOnly || t.stage));
  const paths = [], nodes = [];
  const topicW = 232, branchW = 176, rowH = wide ? 40 : 46, W = wide ? 1240 : Math.min(innerWidth - 24, 640);
  const add = (node, x, y, w) => { node.style.cssText += `left:${x}px;top:${y}px;width:${w}px`; nodes.push(node); };
  const curve = (x1, y1, x2, y2, hue, cls = '') => paths.push(`<path class="${cls}" style="--h:${hue}" d="M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}"/>`);
  const branchNode = (b, list) => {
    const closed = view.closed.has(b.id), known = list.filter(t => level(t.id) === 2).length, stages = new Set(list.map(t => t.stage).filter(Boolean));
    return el('button', { class: 'branch', style: `--h:${b.hue};`, 'aria-expanded': String(!closed),
      html: `${icon(b.icon)}<span>${b.name}<small>${stages.size === 1 ? `Stage ${[...stages]}, ` : ''}${known} of ${list.length}</small></span>${icon(closed ? 'plus' : 'minus')}`,
      onclick: () => { if (closed) view.closed.delete(b.id); else view.closed.add(b.id); route(); $(`[data-branch="${b.id}"]`)?.focus({ preventScroll: true }); }, 'data-branch': b.id });
  };
  const goal = nextUp()?.id;
  const topicNode = (t, b, side) => el('a', { class: `topic ${side} l${level(t.id)}${t.stage ? ' core' : ''}${t.id === goal ? ' goal' : ''}`, href: '#/t/' + t.id, style: `--h:${b.hue};`,
    'aria-label': `${named(t)}. ${LEVELS[level(t.id)]}${t.stage ? ', core path' : ''}` }, el('i'), el('span', {}, named(t)));
  let H = 0, rootY = 0;

  if (wide) {
    const plan = side => {
      let y = 0;
      const items = BRANCHES.filter(b => b.side === side).map(b => {
        const list = listed(b), h = view.closed.has(b.id) ? 64 : Math.max(64, list.length * rowH);
        const item = { b, list, y, h };
        y += h + 30;
        return item;
      });
      return { items, h: y - 30 };
    };
    const left = plan('left'), right = plan('right');
    H = Math.max(left.h, right.h) + 48;
    rootY = H / 2;
    for (const [side, p] of [['left', left], ['right', right]]) {
      const flip = side === 'left', top = (H - p.h) / 2, X = (x, w) => flip ? W - x - w : x;
      for (const { b, list, y, h } of p.items) {
        const cy = top + y + h / 2, bx = 780, tx = bx + branchW + 52;
        const edge = x => flip ? W - x : x;
        curve(edge(W / 2 + 80), rootY, edge(bx), cy, b.hue, 'trunk');
        add(branchNode(b, list), X(bx, branchW), cy - 27, branchW);
        if (view.closed.has(b.id)) continue;
        list.forEach((t, i) => {
          const ty = top + y + (h - list.length * rowH) / 2 + i * rowH + rowH / 2;
          curve(edge(bx + branchW), cy, edge(tx + 9), ty, b.hue, t.stage ? '' : 'deep');
          add(topicNode(t, b, side), X(tx, topicW), ty - rowH / 2, topicW);
        });
      }
    }
    const done = core.filter(t => level(t.id) === 2).length;
    add(el('a', { class: 'root', href: '#/path', html: `<b>${MAP.name}</b><small>${done} of ${core.length} core topics</small>` }), W / 2 - 100, rootY - 44, 200);
    MAP.others.forEach((m, i) => add(otherMap(m), W / 2 - 100, rootY + 54 + 50 * i, 200));
  } else {
    let y = 12;
    for (const m of MAP.others) { add(otherMap(m), 0, y, W); y += 56; }
    for (const b of BRANCHES) {
      const list = listed(b), top = y + 27;
      add(branchNode(b, list), 0, y, W);
      y += 62;
      if (!view.closed.has(b.id)) for (const t of list) {
        paths.push(`<path class="${t.stage ? '' : 'deep'}" style="--h:${b.hue}" d="M22 ${top + 27}V${y + rowH / 2 - 12}q0 12 12 12h12"/>`);
        add(topicNode(t, b, 'right'), 40, y, W - 40);
        y += rowH;
      }
      y += 10;
    }
    H = y + 150;
  }
  world.style.cssText = `width:${W}px;height:${H}px`;
  world.innerHTML = `<svg class="links" width="${W}" height="${H}" aria-hidden="true">${paths.join('')}</svg>`;
  world.append(...nodes);
  return { w: W, h: H, rootY };
}

// ---------- lesson ----------
function lessonPage(t) {
  if (room) return room(main, t, core, level, setLevel);
  const b = branchOf[t.branch], line = t.stage ? core : topics.filter(x => x.branch === t.branch && !x.stage), at = line.indexOf(t);
  const status = el('div', { class: 'status', role: 'group', 'aria-label': 'Your progress' });
  const paint = () => status.replaceChildren(...LEVELS.map((name, i) => el('button', { 'aria-pressed': String(level(t.id) === i), onclick: () => { const saved = setLevel(t.id, i); paint(); if (saved && i === 2) toast(nextUp() ? 'Nice. Next on the core path: ' + named(nextUp()) : 'That was the last core topic. The whole path is done.'); } }, name)));
  paint();
  const part = (name, ic, body, cls = '') => el('section', { class: cls }, el('h2', { html: icon(ic) + name }), el('div', { html: prose(body) }));
  const answer = el('div', { class: 'answer', hidden: true, html: prose(t.a) });
  const show = el('button', { class: 'pill main', disabled: true, onclick: () => { answer.hidden = false; show.hidden = said.hidden = true; } }, 'Compare with the answer');
  const said = el('button', { class: 'pill quiet', onclick: () => { show.disabled = false; show.click(); } }, 'I said it out loud');
  const guess = el('textarea', { id: 'guess', rows: 3, placeholder: 'Your answer, in your own words', 'aria-label': 'Your answer', oninput: () => { show.disabled = guess.value.trim().length < 12; } });
  const step = (x, dir) => x ? el('a', { href: '#/t/' + x.id, class: dir, html: dir === 'prev' ? `${icon('arrow-left')}<span><small>Before</small>${named(x)}</span>` : `<span><small>Next</small>${named(x)}</span>${icon('arrow-right')}` }) : el('span');
  main.className = 'lesson';
  main.replaceChildren(
    el('div', { class: 'band', style: `--h:${b.hue}` }, el('div', {},
      el('p', { class: 'crumb', html: `<a href="#/">${icon(b.icon)}${b.name}</a> <span>${t.stage ? `Stage ${t.stage}: ${STAGES[t.stage - 1].name}` : 'Go deeper'}</span>` }),
      el('h1', { tabindex: '-1' }, named(t)), status)),
    el('div', { class: 'columns' },
      el('div', { class: 'see' }, t.visuals.map(render)),
      el('article', {},
        part('In short', 'book-open', t.what),
        part('You already know this', 'smartphone', t.know),
        t.parts.map(p => el('section', {}, el('h2', {}, p.title), el('div', { html: prose(p.text) }), p.visuals.map(render))),
        part('What AI gets wrong', 'bot', t.ai, 'warn'),
        part('Build it or break it', 'hammer', t.do),
        el('section', { class: 'check' }, el('h2', { html: icon('circle-help') + 'Check yourself' }), el('div', { html: prose(t.q) }), guess, el('div', { class: 'tools' }, show, said), answer),
        part('You’ve got it when', 'target', t.got),
        el('section', {}, el('h2', { html: icon('external-link') + 'Sources, if you want more' }), el('ul', { class: 'refs' }, t.refs.map(r => el('li', {}, el('a', { href: r.url, target: '_blank', rel: 'noopener' }, r.label), el('small', {}, new URL(r.url).hostname.replace('www.', ''))))))),
    ),
    el('nav', { class: 'steps', 'aria-label': 'Next and previous topic' }, step(line[at - 1], 'prev'), step(line[at + 1] || (!t.stage && nextUp()), 'nextone')));
}

// ---------- path ----------
function pathPage() {
  const chip = t => el('a', { class: `chip l${level(t.id)}${t.stage ? '' : ' deep'}`, href: '#/t/' + t.id, style: `--h:${branchOf[t.branch].hue}` }, el('i'), named(t));
  const chips = list => el('div', { class: 'chips' }, list.map(chip));
  // When the path is the map, a stage shows its branches whole, with their deeper topics.
  const steps = list => ORDER ? chips(list) : BRANCHES.filter(b => list.some(t => t.branch === b.id)).map(b => [el('h3', { class: 'part', html: icon(b.icon) + b.name }), chips(topics.filter(t => t.branch === b.id))]).flat();
  const deeper = topics.filter(t => !t.stage);
  main.className = 'path';
  main.replaceChildren(
    el('div', { class: 'intro' },
      el('h1', { tabindex: '-1' }, MAP.title),
      el('p', {}, MAP.intro),
      MAP.others.map(m => el('p', {}, m.line + ' ', el('a', { href: m.href + '#/path' }, m.name), '.')),
      el('ol', { class: 'how' }, [['eye', 'Look', 'Start with the visual. Take one step at a time, and guess what comes next.'], ['book-open', 'Read', 'Take your time. The sources at the end are only for when you want more.'], ['hammer', 'Build or break', 'Do the task. This is where it sticks.'], ['circle-help', 'Explain', 'Answer without looking. If you can’t explain it, it isn’t yours yet.']]
        .map(([i, a, c]) => el('li', { html: `${icon(i)}<b>${a}</b><span>${c}</span>` })))),
    ...STAGES.map((s, i) => {
      const list = core.filter(t => t.stage === i + 1), done = list.filter(t => level(t.id) === 2).length;
      return el('section', { class: 'stagecard' },
        el('div', {}, el('small', {}, `Stage ${i + 1}, ${done} of ${list.length} done`), el('h2', {}, s.name), el('p', {}, s.goal), el('div', { class: 'meter', 'aria-hidden': 'true' }, el('b', { style: `width:${done / list.length * 100}%` })), steps(list)),
        el('div', { class: 'project' }, el('h3', {}, `${MAP.project}, round ${i + 1}`), el('dl', {}, [['Build', s.build], ['Break', s.break], ['Prove', s.prove]].map(([k, v]) => [el('dt', {}, k), el('dd', { html: inline(v) })]).flat())));
    }),
    ORDER ? el('section', { class: 'stagecard deeper' }, el('div', {}, el('h2', {}, 'Go deeper'), el('p', {}, 'Not needed for the first round. Come back when a project makes you curious.'), chips(deeper))) : '');
}

// ---------- search ----------
const box = $('#search'), results = $('#results');
function search() {
  const q = box.value.trim().toLowerCase();
  results.hidden = !q;
  if (!q) return;
  const score = t => t.title.toLowerCase().includes(q) ? 2 : [t.what, ...t.parts.map(p => p.title + p.text), t.ai, t.do, t.lab?.title].join(' ').toLowerCase().includes(q) ? 1 : 0;
  const hits = topics.map(t => [score(t), t]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 8);
  results.replaceChildren(...(hits.length
    ? hits.map(([, t]) => el('a', { href: '#/t/' + t.id }, t.title, el('small', {}, branchOf[t.branch].name)))
    : [el('p', {}, 'Nothing found. Try a shorter word, such as “lock” or “token”.')]));
}
box.addEventListener('input', search);
box.addEventListener('focus', search);
box.addEventListener('keydown', e => { if (e.key === 'Enter') results.querySelector('a')?.click(); if (e.key === 'Escape') { box.value = ''; search(); box.blur(); } });
document.addEventListener('click', e => { if (!e.target.closest('.search') || e.target.closest('#results a')) results.hidden = true; });
document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); box.focus(); } });

// ---------- progress on another device ----------
const dialog = $('#carry-box');
$('#carry').addEventListener('click', () => {
  $('#carry-link').value = `${location.origin}${location.pathname}#/import/${store.link()}`;
  dialog.showModal();
});
$('#carry-copy').addEventListener('click', async () => {
  $('#carry-link').select();
  try { await navigator.clipboard.writeText($('#carry-link').value); toast('Link copied.'); } catch { toast('Copy the selected link by hand.'); }
});
$('#carry-reset').addEventListener('click', () => {
  if (!confirm('Clear progress on all maps in this browser? This can’t be undone.')) return;
  dialog.close();
  if (!store.clear()) return;
  route();
  toast('Progress cleared.');
});
$('#carry-close').addEventListener('click', () => dialog.close());

function importProgress(text) {
  const n = store.import(text);
  if (n === null) return;
  toast(n ? `Added progress for ${n} topic${n > 1 ? 's' : ''}.` : 'This device already has all of that progress.');
}

// ---------- routing ----------
function route() {
  if (!core) return;
  const [, page, arg] = location.hash.split('/');
  if (page === 'import') { importProgress(arg || ''); return location.replace('#/'); }
  const topic = page === 't' && Object.hasOwn(byId, arg) ? byId[arg] : null;
  if (page === 't' && !topic) { toast('That topic doesn’t exist.'); return location.replace('#/'); }
  if (topic) lessonPage(topic);
  else if (page === 'path') pathPage();
  else if (overview && page !== 'map') overview(main, core, level, nextUp(), arg);
  else mapPage();
  document.title = topic ? `${topic.title} · ${MAP.name}` : MAP.name;
  document.querySelectorAll('.top nav a').forEach(a => { if (a.getAttribute('href') === (page === 'path' ? '#/path' : topic ? '' : overview && page === 'map' ? '#/map' : '#/')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}
addEventListener('hashchange', () => { route(); box.value = ''; if (!main.classList.contains('map')) { scrollTo(0, 0); main.querySelector('h1')?.focus({ preventScroll: true }); } });
let wasWide = isWide(), lastWidth = innerWidth;
addEventListener('resize', () => {
  if (!main.classList.contains('map') || innerWidth === lastWidth) return;
  if (wasWide !== isWide()) Object.assign(view, { zoom: null, closed: null, y: null });
  wasWide = isWide(); lastWidth = innerWidth;
  route();
});

try {
  const curriculum = await import(document.body.dataset.map);
  ({ MAP, BRANCHES, STAGES, ORDER } = curriculum);
  if (document.body.dataset.rooms) ({ overview, room } = await import('./security.js'));
  branchOf = Object.fromEntries(BRANCHES.map(b => [b.id, b]));
  const files = await Promise.all(BRANCHES.map(async b => {
    const r = await fetch(`${ROOT}${MAP.dir}${b.id}.md`);
    if (!r.ok) throw new Error(`${b.id}: ${r.status}`);
    return parse(await r.text(), b.id);
  }));
  topics = files.flat();
  byId = Object.fromEntries(topics.map(t => [t.id, t]));
  core = ORDER ? ORDER.map(id => byId[id]) : topics.filter(t => t.stage);
  route();
} catch (e) {
  console.error(e);
  main.replaceChildren(el('p', { class: 'loading' }, 'The lessons didn’t load. Check your connection. ', el('button', { class: 'pill main', onclick: () => location.reload() }, 'Try again')));
}
