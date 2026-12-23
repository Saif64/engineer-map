// Turns the lesson files in content/ into topic objects. Used by the page and by test.mjs.
const KEY = /^(what|know|ai|do|q|a|got|ref|sim|seq|arch|bars|decide|spot): ?(.*)$/;
const VISUAL = new Set(['sim', 'seq', 'arch', 'bars', 'decide', 'spot']);

export function parse(text, branch) {
  const topics = [];
  let topic, field, visual;
  for (const line of text.split('\n')) {
    if (line.startsWith('== ')) {
      const [id, stage, title] = line.slice(3).split(' | ');
      topic = { id, stage: +stage, title, branch, refs: [], visuals: [] };
      topics.push(topic);
      field = visual = null;
      continue;
    }
    const m = line.match(KEY);
    if (m) {
      const [, key, rest] = m;
      field = visual = null;
      if (key === 'ref') {
        const [label, url] = rest.split(' | ');
        topic.refs.push({ label, url });
      } else if (VISUAL.has(key)) {
        visual = { type: key, head: rest, lines: [] };
        topic.visuals.push(visual);
      } else {
        field = key;
        topic[key] = rest;
      }
    } else if (visual && line.trim()) visual.lines.push(line);
    else if (field && line.trim()) topic[field] += '\n' + line;
  }
  for (const t of topics) t.visuals = t.visuals.map(readVisual);
  return topics;
}

function readVisual({ type, head, lines }) {
  if (type === 'sim') return { type, name: head };
  if (type === 'seq' || type === 'arch') return { type, nodes: head.split('; ').map(readNode), steps: lines.map(readStep) };
  if (type === 'bars') {
    const [caption, unit, scale] = head.split(' | ');
    return { type, caption, unit, scale, rows: lines.map(l => { const [label, value, note] = l.split(' | '); return { label, value: +value, note }; }) };
  }
  if (type === 'spot') {
    const explain = lines.find(l => l.startsWith('=>'));
    return { type, caption: head, explain: explain?.slice(3), code: lines.filter(l => l !== explain).map(l => ({ bad: l[0] === '!', text: l.replace(/^!/, '') })) };
  }
  const questions = {};
  let current;
  for (const l of lines) {
    const q = l.match(/^@(\d+) (.*)$/);
    if (q) current = questions[q[1]] = { text: q[2], options: [] };
    else {
      const [label, to] = l.split(' -> ');
      current.options.push(to.startsWith('=') ? { label, result: to.slice(1) } : { label, to });
    }
  }
  return { type, caption: head, questions };
}

function readNode(s) {
  const [key, name, icon, at] = s.trim().split(' ');
  const [x, y] = (at || '0,0').split(',').map(Number);
  return { key, name: name.replaceAll('_', ' '), icon, x, y };
}

function readStep(line) {
  const [move, caption] = line.split(' :: ');
  let m;
  if ((m = move.match(/^\+(\w(?:,\w)*) (.+)$/))) return { kind: 'add', keys: m[1].split(','), label: m[2], caption };
  if ((m = move.match(/^(\w)#(!?) (.+)$/))) return { kind: 'note', bad: !!m[2], from: m[1], to: m[1], label: m[3], caption };
  if ((m = move.match(/^(\w)([>!~])(\w) (.+)$/))) return { kind: 'msg', bad: m[2] === '!', lost: m[2] === '~', from: m[1], to: m[3], label: m[4], caption };
  throw new Error('Cannot read step: ' + line);
}
