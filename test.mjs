// Checks the lessons and simulator logic: node test.mjs. Add --links to request every reference as well.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from './js/parse.js';
import { BRANCHES, ORDER, STAGES } from './js/curriculum.js';
import { sims, where } from './js/sims.js';

const icons = new Set([...readFileSync('icons.svg', 'utf8').matchAll(/id="([^"]+)"/g)].map(m => m[1]));
const topics = BRANCHES.flatMap(b => parse(readFileSync(`content/${b.id}.md`, 'utf8'), b.id));
const ids = new Set(topics.map(t => t.id));

assert.equal(ids.size, topics.length, 'topic ids are unique');
assert.deepEqual([...ORDER].sort(), topics.filter(t => t.stage).map(t => t.id).sort(), 'ORDER lists exactly the core topics');
const stages = ORDER.map(id => topics.find(t => t.id === id).stage);
assert.deepEqual(stages, [...stages].sort(), 'ORDER follows the stages');
assert.equal(Math.max(...stages), STAGES.length);
BRANCHES.forEach(b => assert(icons.has(b.icon), b.icon));

for (const t of topics) {
  for (const key of ['what', 'know', 'ai', 'do', 'q', 'a', 'got']) assert(t[key]?.length > 20, `${t.id}: ${key} is missing`);
  assert(t.refs.length >= 2 && t.refs.every(r => r.label && r.url?.startsWith('https://')), `${t.id}: references`);
  assert(t.visuals.length, `${t.id}: needs a visual`);
  for (const [, id] of JSON.stringify(t).matchAll(/\[\[(\w+)/g)) assert(ids.has(id), `${t.id}: link to unknown topic ${id}`);
  for (const v of t.visuals) {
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
    if (v.type === 'spot') assert(v.explain && v.code.filter(c => c.bad).length === 1, `${t.id}: exactly one faulty line`);
    if (v.type === 'decide') {
      const reached = new Set(['1']);
      Object.values(v.questions).forEach(q => { assert(q.options.length > 1, `${t.id}: "${q.text}"`); q.options.forEach(o => { assert(o.result || v.questions[o.to], `${t.id}: "${o.label}" leads nowhere`); if (o.to) reached.add(o.to); }); });
      assert.equal(reached.size, Object.keys(v.questions).length, `${t.id}: unreachable question`);
    }
  }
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

console.log(`${topics.length} topics, ${ORDER.length} on the core path, ${topics.flatMap(t => t.visuals).length} visuals: all good`);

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
  await Promise.all(Array.from({ length: 10 }, async () => { while (queue.length) lines.push(await check(queue.shift())); }));
  console.log(lines.sort().join('\n'));
}
