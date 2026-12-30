// The visual lesson types: films, message sequences, architecture diagrams, bars, decision trees and spot-the-bug.
// Films and diagrams play on one stage, one step at a time.
import { calm, el, icon, inline } from './dom.js';
import { sims as shared } from './sims.js';
import { sims as mobile } from './sims-mobile.js';

export const sims = { ...shared, ...mobile };

// quiz: a question, wrong answers with "-", the right one with "*", each with its reason.
function quiz(box, { question, options }) {
  const why = el('p', { class: 'why', role: 'status' });
  box.append(el('h3', { html: inline(question) }), el('div', { class: 'answers' }, options.map(o => el('button', { onclick: e => {
    e.currentTarget.className = o.right ? 'yes' : 'no';
    why.className = 'why ' + (o.right ? 'yes' : 'no');
    why.innerHTML = `<b>${o.right ? 'Right.' : 'Not quite.'}</b> ${inline(o.why)}`;
    if (o.right) box.querySelectorAll('.answers button').forEach(b => { b.disabled = true; });
  }, html: inline(o.text) }))), why);
}

export function render(visual) {
  if (visual.type === 'arch') return talk(visual);
  const box = el('section', { class: 'visual ' + visual.type });
  if (visual.type === 'sim') sims[visual.name](box);
  else ({ film, seq: story, bars, decide, spot, quiz })[visual.type](box, visual);
  return box;
}

export const scene = (film, i) => picture(film.items, film.scenes[i].state);

const TONES = { hot: 'Look here', good: 'Works', bad: 'Goes wrong' };

// A film: one big moving stage, its caption, and below it a strip with every step so far. Tap a step to go back to it.
function film(box, { items, scenes }) {
  const used = Object.keys(TONES).filter(tone => scenes.some(s => items.some(n => !s.state[n.key].hidden && s.state[n.key].tone === tone)));
  const actors = items.map(() => el('div')), line = el('p', { class: 'line', 'aria-live': 'polite' });
  let seen = 0;
  const strip = scenes.map((_, i) => el('button', { 'aria-label': `Step ${i + 1}`, disabled: i > 0, onclick: () => go(i) }, picture(items, scenes[i].state), el('i', {}, String(i + 1))));
  const go = i => {
    seen = Math.max(seen, i);
    items.forEach((n, j) => {
      const s = scenes[i].state[n.key];
      actors[j].className = `actor ${n.shape} ${s.tone}${s.hidden ? ' gone' : ''}`;
      actors[j].style.cssText = place(s);
      actors[j].innerHTML = (n.icon ? icon(n.icon) : '') + `<span>${inline(s.label)}</span>`;
    });
    line.innerHTML = `<b>${i + 1}</b><span>${inline(scenes[i].caption)}</span>`;
    strip.forEach((b, j) => { b.disabled = j > seen; b.setAttribute('aria-pressed', String(j === i)); });
  };
  box.append(line, el('div', { class: 'screen big', 'aria-hidden': 'true' }, actors), el('div', { class: 'strip' }, strip),
    el('p', { class: 'legend' }, used.map(tone => el('span', { class: tone }, TONES[tone]))));
  box.more = { left: () => scenes.length - 1 - seen, next: () => seen < scenes.length - 1 && (go(seen + 1), true) };
  go(0);
}

const place = s => `left:${s.x}%;top:${s.y}%;width:${s.w}%;height:${s.h}%`;
const picture = (items, state) => el('div', { class: 'screen', 'aria-hidden': 'true' }, items.filter(n => !state[n.key].hidden)
  .map(n => el('div', { class: `actor ${n.shape} ${state[n.key].tone}`, style: place(state[n.key]), html: (n.icon ? icon(n.icon) : '') + `<span>${inline(state[n.key].label)}</span>` })));

// A diagram as a numbered list: who, does what, to whom, and why it matters. Security Lab reads it this way.
function story(box, { nodes, steps }) {
  const byKey = names(nodes), who = k => el('b', { html: icon(byKey[k].icon) + `<span>${byKey[k].name}</span>` });
  box.append(el('ol', { class: 'panels' }, steps.map(s => {
    const alone = s.kind !== 'msg' || s.from === s.to;
    return el('li', { class: (s.bad ? 'bad' : '') + (s.lost ? ' lost' : '') },
      el('div', { class: alone ? 'act alone' : 'act' }, alone ? (s.keys || [s.from]).map(who) : who(s.from), el('em', { html: inline(s.label) }), alone ? null : who(s.to)),
      el('p', { html: inline(s.caption) }));
  })));
}

const names = nodes => Object.fromEntries(nodes.map(n => [n.key, n]));

// Characters who talk: a message flies from one to the other. Tap a character to see its next part.
const RING = { 2: [[0, 0], [1, 0]], 3: [[0, 0], [1, 0], [.5, 1]], 4: [[0, 0], [1, 0], [1, 1], [0, 1]], 5: [[0, 0], [1, 0], [2, 0], [1.5, 1], [.5, 1]], 6: [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [0, 1]] };
export function talk({ type, nodes, steps }) {
  const tall = nodes.some(n => n.y > 2); // more than three rows lie better on their side
  const at = type === 'arch' ? nodes.map(n => tall ? [n.y, n.x] : [n.x, n.y]) : RING[nodes.length];
  const cols = Math.max(...at.map(p => Math.floor(p[0]))) + 1, rows = Math.max(...at.map(p => p[1])) + 1;
  const spot = Object.fromEntries(nodes.map((n, i) => [n.key, [(at[i][0] + .5) / cols * 100, (at[i][1] + .5) / rows * 100]]));
  const name = Object.fromEntries(nodes.map(n => [n.key, n.name]));
  let i = -1, seen = -1;
  const who = Object.fromEntries(nodes.map(n => [n.key, el('button', { class: 'who', style: `left:${spot[n.key][0]}%;top:${spot[n.key][1]}%`, onclick: () => tap(n.key), html: `<i>${icon(n.icon)}</i><span>${n.name}</span>` })]));
  const talk = s => s.kind === 'msg' && s.from !== s.to, road = {};
  steps.filter(talk).forEach(s => { road[[s.from, s.to].sort()] ??= `<line x1="${spot[s.from][0]}%" y1="${spot[s.from][1]}%" x2="${spot[s.to][0]}%" y2="${spot[s.to][1]}%"/>`; });
  const web = el('div', { class: 'roads', html: `<svg aria-hidden="true">${Object.values(road).join('')}</svg>` }), lines = Object.fromEntries(Object.keys(road).map((k, j) => [k, web.querySelectorAll('line')[j]]));
  const token = el('div', { class: 'token', 'aria-hidden': 'true' }), words = el('div', { class: 'words', 'aria-live': 'polite' });
  const pips = steps.map((_, j) => el('button', { 'aria-label': `Step ${j + 1}`, onclick: () => go(j) }, String(j + 1)));
  const place = p => ({ left: p[0] + '%', top: p[1] + '%' });
  const paint = () => pips.forEach((p, j) => { p.className = j <= seen ? 'past' : ''; p.setAttribute('aria-pressed', String(i === j)); });
  function go(j) {
    const s = steps[j], one = !talk(s), [a, b] = one ? [spot[(s.keys || [s.from])[0]]] : [spot[s.from], spot[s.to]];
    i = j; seen = Math.max(seen, j);
    for (const n of nodes) who[n.key].className = 'who' + (one ? (s.keys || [s.from]).includes(n.key) ? ' from' : '' : n.key === s.from ? ' from' : n.key === s.to ? s.lost ? '' : s.bad ? ' to bad' : ' to' : '');
    for (const [k, l] of Object.entries(lines)) l.setAttribute('class', !one && k === String([s.from, s.to].sort()) ? s.bad || s.lost ? 'on bad' : 'on' : steps.slice(0, seen + 1).some(x => talk(x) && String([x.from, x.to].sort()) === k) ? 'used' : '');
    words.innerHTML = `<small>${one ? (s.keys || [s.from]).map(k => name[k]).join(', ') : `${name[s.from]} ${icon('arrow-right')} ${name[s.to]}`}</small><b>${inline(s.label)}</b><p>${inline(s.caption)}</p>`;
    token.className = 'token' + (s.bad || s.lost ? ' bad' : ''); token.innerHTML = icon(s.bad || s.lost ? 'x' : one ? 'activity' : 'mail');
    const end = one ? a : s.lost ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : b;
    Object.assign(token.style, place(end)); token.classList.toggle('rest', !s.lost);
    if (!one && !calm()) token.animate([{ ...place(a), translate: '-50% -50%', scale: .3 }, { ...place(a), translate: '-50% -50%', scale: 1.25, offset: .2 }, { ...place(end), translate: '-50% -50%', scale: 1.25, offset: .85 }, {}], { duration: 1100, easing: 'ease-in-out' });
    paint();
  }
  function tap(k) {
    const mine = steps.map((s, j) => (s.keys || [s.from, s.to]).includes(k) ? j : -1).filter(j => j >= 0);
    if (mine.length) go(mine.find(j => j > i) ?? mine[0]);
  }
  const stage = el('div', { class: 'cast', style: `--rows:${rows};--cols:${cols}` }, web, Object.values(who), token);
  const box = el('section', { class: 'visual talk' }, stage, words, el('div', { class: 'pips' }, pips));
  box.more = { left: () => steps.length - 1 - seen, next: () => seen < steps.length - 1 && (go(seen + 1), true) };
  go(0);
  return box;
}

function bars(box, { caption, unit, scale, rows }) {
  const max = Math.max(...rows.map(r => r.value));
  const width = v => scale === 'log' ? Math.max(2, Math.log10(v + 1) / Math.log10(max + 1) * 100) : Math.max(1.5, v / max * 100);
  box.append(el('h3', {}, caption), el('ul', { class: 'barlist' }, rows.map(r =>
    el('li', {}, el('span', {}, r.label), el('b', { style: `width:${width(r.value)}%` }),
      el('small', {}, scale === 'log' ? r.note : `${r.value} ${unit}: ${r.note}`)))));
}

function decide(box, { caption, questions }) {
  const trail = el('ol', { class: 'trail' }), body = el('div', { 'aria-live': 'polite' });
  const again = el('button', { class: 'pill', html: icon('rotate-ccw') + 'Start over', onclick: () => { trail.replaceChildren(); ask('1'); } });
  const ask = id => {
    const q = questions[id];
    again.hidden = id === '1';
    body.replaceChildren(el('p', { class: 'ask' }, q.text), el('div', { class: 'options' }, q.options.map(o =>
      el('button', { onclick: () => {
        trail.append(el('li', {}, `${q.text} `, el('b', {}, o.label)));
        if (o.to) return ask(o.to);
        body.replaceChildren(el('p', { class: 'result', html: inline(o.result) }));
        again.hidden = false;
      } }, o.label))));
  };
  box.append(el('h3', {}, caption), trail, body, again);
  ask('1');
}

function spot(box, { caption, code, explain }) {
  let misses = 0;
  const say = el('p', { class: 'say', 'aria-live': 'polite' });
  const found = () => {
    lines.forEach((l, i) => { l.disabled = true; l.classList.toggle('hit', code[i].bad); });
    say.innerHTML = inline(explain);
    say.className = 'say result';
    show.hidden = true;
  };
  const show = el('button', { class: 'pill', hidden: true, onclick: found }, 'Show me');
  const lines = code.map(c => el('button', { onclick: e => {
    if (c.bad) return found();
    e.currentTarget.classList.add('miss');
    say.textContent = ++misses === 1 ? 'Not that one. Imagine it running twice, or with hostile input.' : 'Not that one either. Keep looking.';
    show.hidden = misses < 2;
  } }, c.text));
  box.append(el('h3', {}, caption), el('div', { class: 'code' }, lines), say, show);
}
