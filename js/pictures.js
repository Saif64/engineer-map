// Pictures made from the words: each sentence shows the things it names, as icons with the word itself below.
import { el, icon } from './dom.js';

// Strong words first. The weak ones after "?" only fill in when little else is found.
const SIGNS = Object.entries({
  'venetian-mask': 'attackers?|thie(?:f|ves)|malware|phishing', 'gamepad-2': 'games?', smartphone: 'phones?|your app|devices?|android|ios|iphone', camera: 'camera|qr codes?', 'brick-wall': 'walls?|firewall', lock: 'sandbox|locks?|locked|encrypt(?:ed|ion|s)?|secrets?|padlock',
  key: 'keys?|passwords?|credentials?', tag: 'tokens?', shield: 'system|kernel|permissions?|security', fingerprint: 'identity|fingerprints?|biometrics?|signatures?|signed|certificates?|user number', 'memory-stick': 'memory|ram', cpu: 'process(?:es|or)?|cpu|cores?', activity: 'main thread|threads?|workers?|isolates?',
  folder: 'folders?|directory', 'file-text': 'files?|documents?|logs?', 'hard-drive': 'disk|storage', database: 'databases?|sqlite|tables?', server: 'servers?|backend|api', cloud: 'cloud', wifi: 'wi-fi|offline|weak signal', network: 'networks?|connections?', globe: 'internet|web|dns|domains?|browser',
  users: 'teams?|people|everyone|customers', user: 'users?|person|owner|someone', landmark: 'banks?', 'credit-card': 'payments?|cards?|wallets?|money|balance|amount', image: 'images?|pictures?|photos?|pixels?', mail: 'messages?|emails?|requests?', bell: 'push notifications?|notifications?', phone: 'phone calls?|a call', mic: 'microphone',
  layers: 'layers?|widgets?|trees?|stack', box: 'librar(?:y|ies)|packages?|modules?|box|container', 'git-branch': 'branch(?:es)?|versions?', rocket: 'releases?|launch(?:es|ed)?', 'refresh-cw': 'retr(?:y|ies)|again|loops?|refresh|sync', gauge: 'frames?|performance|speed', zap: 'cache[sd]?|fast(?:er)?|instantly', 'battery-low': 'battery', moon: 'background|asleep|suspended', 'trash-2': 'deletes?|deleted|removed?',
  clock: 'seconds|minutes?|hours?|milliseconds?|clock', timer: 'timeouts?|deadline|timer', copy: 'cop(?:y|ies)|duplicates?', link: 'links?|urls?', bug: 'crash(?:es|ed)?|bugs?', 'triangle-alert': 'errors?|fails?|failed|failure|danger', braces: 'json|code|functions?|objects?|class', settings: 'settings|config(?:uration)?', bot: 'ai|language models?|chatbots?', palette: 'colou?rs?|theme', flag: 'flags?', search: 'search', 'list-ordered': 'queues?|lists?', scale: 'trade-offs?|cost',
  upload: 'uploads?', download: 'downloads?', 'message-circle': 'dialogs?|chat', 'door-open': 'doors?', house: 'rooms?|house|home', calculator: 'numbers?|address(?:es)?', terminal: 'terminal|command', 'undo-2': 'undo|rollback|roll back', target: 'goal|target', hammer: 'build|builds|tools?', eye: '?screens?|see|visible', hourglass: '?waits?|waiting|slow', play: '?runs?|starts?', pencil: '?writes?|change[sd]?|draws?', hand: '?taps?|touch(?:es)?|asks?|asking', check: '?answers?|tests?|works?', 'circle-x': '?wrong|lost|gone|nothing', 'circle-help': '?why|questions?', maximize: '?sizes?|width|largest|biggest', map: '?places?|position|region', 'share-2': '?merges?|merged|parts?|pieces?', star: '?rules?|values?', 'circle-check': '?once|good|success',
}).map(([name, w]) => [name, new RegExp(`\\b(?:${w.replace(/^\?/, '')})\\b`, 'i'), w[0] === '?']);
// The text as it's read, without markup.
const bare = text => text.replace(/```[^]*?```/g, ' ').replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, '$1').replace(/[*`]/g, '');

export function signs(text) {
  const all = SIGNS.map(([name, re, weak]) => { const m = bare(text).match(re); return m && { name, word: m[0], at: m.index, weak }; }).filter(Boolean).sort((a, b) => a.weak - b.weak || a.at - b.at);
  return all.filter((x, i) => !all.slice(0, i).some(y => x.at < y.at + y.word.length && y.at < x.at + x.word.length) && (!x.weak || i < 2)).slice(0, 4).sort((a, b) => a.at - b.at);
}

export function art(text) {
  const list = signs(text);
  return el('div', { class: `art n${list.length || 1}`, 'aria-hidden': 'true' }, (list.length ? list : [{ name: 'book-open' }]).map(x => el('div', {}, el('i', { html: icon(x.name) }), x.word && el('b', {}, x.word.toLowerCase()))));
}

// The same words get the same colour in the text. Tap one and its picture jumps.
export function tie(text, box) {
  signs(text).forEach((s, i) => {
    const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) {
      const at = n.data.search(new RegExp(`\\b${s.word}\\b`));
      if (at < 0 || n.parentNode.closest('a, code, mark')) continue;
      const word = n.splitText(at); word.splitText(s.word.length);
      const mark = el('mark', { class: 'c' + (i + 1) }, s.word); word.replaceWith(mark); break;
    }
  });
  return box;
}
