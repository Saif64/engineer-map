// Turns the lesson files in content/ into topic objects. Used by the page and by test.mjs.
const KEY = /^(what|know|ai|do|q|a|got|ref|part|sim|seq|arch|bars|decide|spot|film|quiz|lab): ?(.*)$/;
const VISUAL = new Set(['sim', 'seq', 'arch', 'bars', 'decide', 'spot', 'film', 'quiz', 'lab']);

export function parse(text, branch) {
  const topics = [];
  let topic, field, visual, part, code = false;
  for (const line of text.split('\n')) {
    // Inside a code block every line is text, blank ones too.
    if (field && (code || line.startsWith('```'))) {
      if (line.startsWith('```')) code = !code;
      (part || topic)[field] += '\n' + line;
      continue;
    }
    if (line.startsWith('== ')) {
      const [id, stage, title] = line.slice(3).split(' | ');
      topic = { id, stage: +stage, title, branch, refs: [], parts: [], visuals: [] };
      topics.push(topic);
      field = visual = part = null;
      continue;
    }
    const m = line.match(KEY);
    if (m) {
      const [, key, rest] = m;
      if (visual?.type === 'lab' || (key === 'lab' && part)) {
        throw new Error(topic.id + ': a lab must be the final top-level block');
      }
      field = visual = null;
      if (!VISUAL.has(key)) part = null;
      if (key === 'part') {
        part = { title: rest, text: '', visuals: [] };
        topic.parts.push(part);
        field = 'text';
      } else if (key === 'ref') {
        const [label, url] = rest.split(' | ');
        topic.refs.push({ label, url });
      } else if (VISUAL.has(key)) {
        visual = { type: key, head: rest, lines: [] };
        (part || topic).visuals.push(visual); // a visual under a part is shown inside the text
      } else {
        field = key;
        topic[key] = rest;
      }
    } else if (visual && line.trim()) visual.lines.push(line);
    else if (field && line.trim()) (part || topic)[field] += '\n' + line;
  }
  for (const x of topics.flatMap(t => [t, ...t.parts])) {
    x.visuals = x.visuals.map(readVisual);
    if (x.visuals.at(-1)?.type === 'lab') x.lab = x.visuals.pop();
  }
  return topics;
}

function readVisual({ type, head, lines }) {
  if (type === 'sim') return { type, name: head };
  if (type === 'lab') {
    const evidence = [], tasks = [], cases = [], controls = [];
    for (const line of lines) {
      const [a, b, c, d] = line.slice(2).split(' | ');
      if (line.startsWith('? ')) tasks.push({ prompt: a, answer: b, hint: c, why: d });
      else if (line.startsWith('> ')) cases.push({ id: a, label: b, expected: c });
      else if (line.startsWith('+ ')) controls.push({ label: a, blocks: b.split(',') });
      else evidence.push(line);
    }
    return { type, title: head, evidence: evidence.join('\n'), tasks, cases, controls };
  }
  if (type === 'film') return readFilm(head, lines);
  if (type === 'quiz') return { type, question: head, options: lines.map(l => { const [text, why] = l.slice(2).split(' :: '); return { right: l[0] === '*', text, why }; }) };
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

// A film: things on a stage of 100 by 100, then scenes that move, resize, recolour or relabel them.
//   A box 2,6 46x88 Your app          key, shape (box, chip, icon:name, text, fill), left,top, width x height, label
//   ~t chip 8,30 24x16 token          ~ means hidden at the start
//   > t show; t 60,30 bad "refused" :: The caption of this scene.
function readFilm(title, lines) {
  const items = [], scenes = [];
  let state = {};
  for (const line of lines) {
    let m;
    if ((m = line.match(/^(~?)(\w) (box|chip|icon|text|fill)(?::([\w-]+))? ([\d.]+),([\d.]+) ([\d.]+)x([\d.]+) ?(.*)$/))) {
      const [, off, key, shape, icon, x, y, w, h, label] = m;
      items.push({ key, shape, icon });
      state = { ...state, [key]: { x: +x, y: +y, w: +w, h: +h, label, tone: 'plain', hidden: !!off } };
    } else if ((m = line.match(/^> ?(.*?) ?:: (.+)$/))) {
      state = { ...state };
      for (const change of m[1].split('; ').filter(Boolean)) {
        const [, key, words, label] = change.match(/^(\w)((?: [\w.,]+)*)(?: "([^"]*)")?$/) || [];
        if (!state[key]) throw new Error('Cannot read film change: ' + change);
        const now = state[key] = { ...state[key] };
        if (label != null) now.label = label;
        for (const word of words.trim().split(' ').filter(Boolean)) {
          let n;
          if ((n = word.match(/^([\d.]+),([\d.]+)$/))) [now.x, now.y] = [+n[1], +n[2]];
          else if ((n = word.match(/^([\d.]+)x([\d.]+)$/))) [now.w, now.h] = [+n[1], +n[2]];
          else if (word === 'show' || word === 'hide') now.hidden = word === 'hide';
          else if (/^(plain|hot|good|bad|dim)$/.test(word)) now.tone = word;
          else throw new Error(`Cannot read "${word}" in film change: ${change}`);
        }
      }
      scenes.push({ state, caption: m[2] });
    } else throw new Error('Cannot read film line: ' + line);
  }
  return { type: 'film', title, items, scenes };
}
