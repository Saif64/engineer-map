// Checks the lessons and simulator logic: node test.mjs. Add --links to request every reference as well.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from './js/parse.js';
import * as first from './js/curriculum.js';
import * as mobile from './js/curriculum-mobile.js';
import * as security from './js/curriculum-security.js';
import { labScore, matches, replay } from './js/security.js';
import { progressStore, topicIds } from './js/progress.js';
import { where } from './js/sims.js';
import { contrastRatio, mergeEdits } from './js/sims-mobile.js';
import { sims } from './js/visuals.js';
import { beats } from './js/pages.js';
import { signs } from './js/pictures.js';

for (const bad of ['lab: One\nlab: Two', 'lab: One\nwhat: Later', 'part: Text\nlab: Nested']) {
  assert.throws(() => parse('== sample | 1 | Example\n' + bad, 'example'), /final top-level block/);
}

const icons = new Set([...readFileSync('icons.svg', 'utf8').matchAll(/id="([^"]+)"/g)].map(m => m[1]));
const maps = [[first, './'], [mobile, 'mobile-engineer/'], [security, 'security-engineer/']].map(([m, path]) => ({
  ...m, url: new URL(path, import.meta.url).href,
  topics: m.BRANCHES.flatMap(b => parse(readFileSync(`${m.MAP.dir}${b.id}.md`, 'utf8'), b.id)),
}));
const topics = maps.flatMap(m => m.topics);
const ids = new Set(topics.map(t => t.id));

assert.deepEqual(topicIds, ids, 'keep the cross-map progress index in sync with lesson IDs');
assert.equal(maps[2].topics.length, 60, 'Security Lab room count');
assert.equal(maps[2].topics.filter(t => t.lab?.cases.length).length, 13, 'security control simulators');

// Two already-open tabs, a rejected write, then a cross-map transfer.
const local = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
let saved, blocked = false, warnings = 0;
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: () => saved,
  setItem(key, value) {
    assert.equal(key, 'engineer-map');
    if (blocked) throw new Error('No space');
    saved = value;
  },
} });
const tab = progressStore(() => warnings++), otherTab = progressStore(() => warnings++);
assert(tab.set('mproc', 2));
assert(otherTab.set('secscope', 1));
assert.deepEqual(JSON.parse(saved), { mproc: 2, secscope: 1 });
tab.refresh();
assert.equal(tab.level('secscope'), 1);
assert.equal(tab.import('unknown-2.secscope-2-extra.mproc-1.tap-2'), 1);
assert.deepEqual(JSON.parse(saved), { mproc: 2, secscope: 1, tap: 2 });
blocked = true;
assert.equal(tab.clear(), false);
assert.equal(tab.import('secscope-2'), null);
assert.equal(warnings, 2);
assert(tab.link().includes('secscope-2'));
assert.equal(JSON.parse(saved).secscope, 1);
blocked = false;
assert(tab.set('tap', 0));
assert.deepEqual(JSON.parse(saved), { mproc: 2, secscope: 2 });
assert(otherTab.clear());
tab.refresh();
assert.equal(tab.link(), '');
if (local) Object.defineProperty(globalThis, 'localStorage', local);
else delete globalThis.localStorage;

assert.equal(ids.size, topics.length, 'topic ids are unique across all maps, because they share the saved progress');
assert(topics.every(t => /^[a-z0-9]{2,12}$/.test(t.id)), 'ids fit the progress link');
assert.deepEqual(Object.keys(sims).filter(n => !topics.some(t => t.visuals.some(v => v.name === n))), [], 'every simulator is used');

// Films are written as text, so nobody sees a mistake until the page draws it. Sizes are for the smallest stage: 316 by 211 px on a phone.
const problems = new Set(), film = (ok, text) => ok || problems.add(text); // all at once, so they can be fixed in one go
function checkFilm({ title, items, scenes }, id) {
  const say = (i, text) => `${id}: film "${title}", scene ${i + 1}: ${text}`;
  film(scenes.length >= 3, `${id}: film "${title}" needs at least 3 scenes`);
  items.forEach(n => {
    film(n.shape !== 'icon' || icons.has(n.icon), `${id}: film "${title}": icon ${n.icon}`);
    film(!n.icon || icons.has(n.icon), `${id}: film "${title}": icon ${n.icon}`);
    film(scenes.some(s => !s.state[n.key].hidden), `${id}: film "${title}": ${n.key} never appears`);
  });
  scenes.forEach(({ state, caption }, i) => {
    film(caption.length <= 220, say(i, `the caption has ${caption.length} letters, 220 is the most`));
    const seen = items.map(n => ({ ...n, ...state[n.key] })).filter(n => !n.hidden);
    for (const n of seen) {
      film(n.x + n.w <= 100.01 && n.y + n.h <= 100.01, say(i, `${n.key} leaves the stage`));
      const plain = n.label.replace(/[`*]/g, ''), beside = n.icon && n.shape !== 'icon' ? 20 : 0;
      const room = n.w * 3.16 - 12 - beside, lines = Math.ceil(plain.length * 6.7 / room);
      const longest = Math.max(0, ...plain.split(/[ -]/).map(w => w.length * 6.7));
      const high = lines * 14 + 8 + (n.shape === 'icon' ? 30 : 0);
      if (plain) film(longest <= room && high <= n.h * 2.11 + 1, `${id}: film "${title}": "${plain}" doesn’t fit in ${n.key} (${n.w}x${n.h}). Make it bigger or the label shorter`);
    }
    const inside = (a, b) => b.shape === 'box' && a.x >= b.x && a.x + a.w <= b.x + b.w && a.y >= b.y + (b.label ? 12 : 0) && a.y + a.h <= b.y + b.h;
    const bars = (a, b) => [a, b].every(n => n.shape === 'fill'); // bars may lie on each other, such as a level inside a tank
    seen.forEach((a, j) => seen.slice(j + 1).forEach(b => {
      const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
      film(apart || inside(a, b) || inside(b, a) || bars(a, b), say(i, `${a.key} and ${b.key} overlap. Inside a box with a label, start 12 lower than the box`));
    }));
  });
}

for (const { BRANCHES, STAGES, MAP, topics, url, ORDER = topics.filter(t => t.stage).map(t => t.id) } of maps) {
const here = new Set(topics.map(t => t.id));
assert.deepEqual(MAP.others.map(m => new URL(m.href, url).href).sort(), maps.filter(m => m.url !== url).map(m => m.url).sort());
if (MAP === security.MAP) {
  assert.equal(ORDER.length, topics.length);
  assert.deepEqual([...new Set(topics.map(t => t.stage))], STAGES.map((s, i) => i + 1));
  for (const b of BRANCHES) assert.equal(new Set(topics.filter(t => t.branch === b.id).map(t => t.stage)).size, 1);
}
assert.deepEqual([...ORDER].sort(), topics.filter(t => t.stage).map(t => t.id).sort(), 'ORDER lists exactly the core topics');
const stages = ORDER.map(id => topics.find(t => t.id === id).stage);
assert.deepEqual(stages, [...stages].sort((a, b) => a - b), 'the path follows the stages');
assert.equal(Math.max(...stages), STAGES.length);
BRANCHES.forEach(b => assert(icons.has(b.icon), b.icon));

for (const t of topics) {
  for (const key of ['what', 'know', 'ai', 'do', 'q', 'a', 'got']) assert(t[key]?.length > 20, `${t.id}: ${key} is missing`);
  assert(t.refs.length >= 2 && t.refs.every(r => r.label && r.url?.startsWith('https://')), `${t.id}: references`);
  if (MAP === security.MAP) {
    const { title, evidence, tasks, controls, cases } = t.lab;
    assert(title && evidence && t.parts.length >= 2 && tasks.length >= 2, t.id);
    for (const q of tasks) assert(q.prompt && q.answer?.trim() && q.answer.length <= 60 && q.hint && q.why, t.id);
    assert.equal(tasks.length, 2, t.id);
    for (const q of tasks) {
      assert(matches('  ' + q.answer.toUpperCase() + '  ', q.answer));
      assert(!matches('', q.answer) && !matches(q.answer + '-extra', q.answer));
    }
    assert.equal(labScore(t.lab, 0, false).level, 0);
    assert.equal(labScore(t.lab, 1, false).level, 1);
    assert.equal(labScore(t.lab, 2, false).level, cases.length ? 1 : 2);
    if (cases.length || controls.length) {
      assert.equal(labScore(t.lab, 1, true).level, 1);
      assert.equal(labScore(t.lab, 2, true).level, 2);
      const expected = cases.map(c => c.expected);
      assert(expected.includes('allow') && expected.includes('block') && controls.length <= 8, t.id);
      assert.equal(new Set(cases.map(c => c.id)).size, cases.length, t.id);
      for (const c of controls) assert(c.blocks.every(id => cases.some(r => r.id === id)), t.id);
      const runs = Array.from({ length: 2 ** controls.length }, (_, mask) =>
        replay(cases, controls.filter((_, i) => mask & (1 << i))));
      assert(runs.some(run => run.every((v, i) => v === expected[i])), `${t.id}: unsolvable controls`);
      assert.deepEqual(runs[0], cases.map(() => 'allow'));
    }
  }
  assert(t.visuals.length, `${t.id}: needs a visual`);
  for (const text of [t.what, t.do, t.a, ...t.parts.map(p => p.text)]) assert((text.match(/^```/gm) || []).length % 2 === 0, `${t.id}: a code block isn’t closed`);
  for (const [, map, id] of JSON.stringify(t).matchAll(/\[\[([\w.-]+\/)?(\w+)/g)) assert(map ? maps.find(m => m.url === new URL(map, url).href && m.url !== url)?.topics.some(x => x.id === id) : here.has(id), `${t.id}: link to unknown topic ${map || ''}${id}`);
  for (const v of [t, ...t.parts].flatMap(x => x.visuals)) {
    if (v.type === 'film') checkFilm(v, t.id);
    if (v.type === 'sim') assert(sims[v.name], `${t.id}: no simulator ${v.name}`);
    if (v.type === 'seq' || v.type === 'arch') {
      const keys = new Set(v.nodes.map(n => n.key));
      assert.equal(keys.size, v.nodes.length, `${t.id}: duplicate node`);
      v.nodes.forEach(n => assert(icons.has(n.icon), `${t.id}: icon ${n.icon}`));
      if (v.type === 'arch') assert.equal(new Set(v.nodes.map(n => `${n.x},${n.y}`)).size, v.nodes.length, `${t.id}: two nodes in one place`);
      for (const s of v.steps) {
        assert(s.caption && (s.keys || [s.from, s.to]).every(k => keys.has(k)), `${t.id}: step "${s.label}"`);
        if (v.type === 'seq' && s.kind === 'msg') assert.notEqual(s.from, s.to, `${t.id}: "${s.label}" goes nowhere`);
      }
    }
    if (v.type === 'bars') assert(v.rows.every(r => r.value > 0 && r.note), `${t.id}: bars`);
    if (v.type === 'quiz') assert(v.question && v.options.length > 2 && v.options.every(o => o.text && o.why) && v.options.filter(o => o.right).length === 1, `${t.id}: quiz "${v.question}"`);
    if (v.type === 'spot') assert(v.explain && v.code.filter(c => c.bad).length === 1, `${t.id}: exactly one faulty line`);
    if (v.type === 'decide') {
      const reached = new Set(['1']);
      Object.values(v.questions).forEach(q => { assert(q.options.length > 1, `${t.id}: "${q.text}"`); q.options.forEach(o => { assert(o.result || v.questions[o.to], `${t.id}: "${o.label}" leads nowhere`); if (o.to) reached.add(o.to); }); });
      assert.equal(reached.size, Object.keys(v.questions).length, `${t.id}: unreachable question`);
    }
  }
}
console.log(`${MAP.name}: ${topics.length} topics, ${ORDER.length} on the core path, ${topics.flatMap(t => [t, ...t.parts]).flatMap(x => x.visuals).length} visuals, ${topics.filter(t => t.parts.length).length} full lessons`);
}

// Cutting a lesson into comic panels must not lose a word, and every picture must exist.
const words = s => s.replace(/^```.*$|^- |^\d+\. |\*\*|[:.,]/gm, ' ').split(/\s+/).filter(Boolean).join(' ');
for (const t of topics) for (const text of [t.what, t.do, ...t.parts.map(p => p.text)]) {
  const cut = beats(text);
  assert.equal(words(cut.map(b => (b.lead ? b.lead + ' ' : '') + b.text).join('\n')), words(text), `${t.id}: the panels say the same as the text`);
  for (const b of cut) for (const s of signs(b.text)) assert(icons.has(s.name), `icon ${s.name}`);
}

// The SQL injection demo must behave like a real WHERE clause.
const admin = { name: 'admin', pass: 'secret' }, login = (n, p) => where(`name = '${n}' AND pass = '${p}'`)(admin);
assert.equal(login('admin', 'secret'), true);
assert.equal(login('admin', 'nope'), false);
assert.equal(login("admin' --", 'nope'), true);
assert.equal(login('admin', "x' OR '1'='1"), true);
assert.equal(login("o''brien", 'x'), false);
assert.throws(() => login("admin'", 'x'), SyntaxError);
assert.throws(() => login("x' OR", 'x'), SyntaxError);

// Reference values: black on white is 21, and #767676 is the lightest grey that passes on white.
assert.equal(contrastRatio('#000000', '#ffffff'), 21);
assert(contrastRatio('#767676', '#ffffff') >= 4.5 && contrastRatio('#777777', '#ffffff') < 4.5);

const base = { name: 'Mina', number: '1', limit: 100 };
assert.deepEqual(mergeEdits(base, { name: 'M' }, { number: '2' }, 'last'), { result: { name: 'Mina', number: '2', limit: 100 }, lost: ['name'] });
assert.deepEqual(mergeEdits(base, { name: 'M' }, { number: '2' }, 'field'), { result: { name: 'M', number: '2', limit: 100 }, lost: [] });
assert.deepEqual(mergeEdits(base, { limit: 150 }, { limit: 130 }, 'field').lost, ['limit']);
assert.deepEqual(mergeEdits(base, { limit: 150 }, { limit: 130 }, 'operation'), { result: { ...base, limit: 180 }, lost: [] });

assert.equal(problems.size, 0, '\n' + [...problems].join('\n'));
console.log('all good');

if (process.argv.includes('--links')) {
  const urls = [...new Set(topics.flatMap(t => t.refs.map(r => r.url)))];
  const check = async url => {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/140 Safari/537.36' }, signal: AbortSignal.timeout(25000) });
      const type = r.headers.get('content-type') || '';
      const title = type.includes('html') ? (await r.text()).match(/<title[^>]*>([^<]*)/i)?.[1].trim().replace(/\s+/g, ' ').slice(0, 80) : type;
      return `${r.status} ${url}${r.url !== url ? ' => ' + r.url : ''} | ${title}`;
    } catch (e) { return `ERR ${url} | ${e.cause?.code || e.name}`; }
  };
  const queue = [...urls], lines = [];
  await Promise.all(Array.from({ length: 24 }, async () => { while (queue.length) lines.push(await check(queue.shift())); }));
  console.log(lines.sort().join('\n'));
}
