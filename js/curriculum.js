// The first map: its texts, branches in map order, and the six stages of the core path.
export const MAP = {
  name: 'Engineer map', dir: 'content/', project: 'The wallet',
  title: 'One small system, six rounds',
  intro: 'You build one thing the whole way through: a tiny wallet that moves money between accounts. Every stage makes it harder to break, and you’re the one breaking it. Any language will do. Let AI type if you like, but you decide, you predict and you prove.',
  others: [
    { href: 'mobile-engineer/', name: 'Mobile engineer', line: 'The other half is the app in someone’s hand:' },
    { href: 'security-engineer/', name: 'Security engineer', line: 'Practice ethical testing and defense in' },
  ],
};

export const BRANCHES = [
  { id: 'foundations', name: 'Foundations', icon: 'cpu', hue: 45, side: 'left' },
  { id: 'networking', name: 'Networking', icon: 'network', hue: 215, side: 'left' },
  { id: 'backend', name: 'Backend & APIs', icon: 'server', hue: 160, side: 'left' },
  { id: 'data', name: 'Data', icon: 'database', hue: 260, side: 'left' },
  { id: 'judgment', name: 'Judgment', icon: 'scale', hue: 95, side: 'left' },
  { id: 'ai', name: 'Working with AI', icon: 'bot', hue: 330, side: 'left' },
  { id: 'distributed', name: 'Distributed systems', icon: 'share-2', hue: 190, side: 'right' },
  { id: 'design', name: 'System design', icon: 'pencil-ruler', hue: 290, side: 'right' },
  { id: 'security', name: 'Security & hacking', icon: 'shield', hue: 20, side: 'right' },
  { id: 'operations', name: 'Running it', icon: 'activity', hue: 130, side: 'right' },
];

export const STAGES = [
  { name: 'Follow one request', goal: 'See what really happens between a tap and an answer.',
    build: 'The smallest possible server that answers `GET /balance`. Put it on the internet behind HTTPS and call it from your phone.',
    break: 'Add 300 ms of delay and 5% packet loss. Then block its only worker and watch everyone else wait.',
    prove: 'One drawing of the whole journey with your own measured times on it, explained out loud to someone.' },
  { name: 'Never lose a cent', goal: 'Keep data correct when things overlap, repeat and crash.',
    build: 'Accounts, a double-entry ledger and a transfer endpoint with idempotency keys.',
    break: 'Kill the process in the middle of a transfer. Fire 50 parallel requests with one key, then 50 with different keys at a balance that covers one.',
    prove: 'A test you can run 100 times in a row: the entries always sum to zero and no balance goes below it.' },
  { name: 'Survive failure and load', goal: 'Stay useful when machines, networks and partners misbehave.',
    build: 'Two copies behind a load balancer, receipts sent through an outbox and a queue, a cache and a rate limit.',
    break: 'Kill a copy. Make a dependency take 10 seconds. Deliver each event twice. Send ten times the traffic.',
    prove: 'A graph of latency against load with the knee marked, and a table: what fails, and what the user sees.' },
  { name: 'Break in, then lock it', goal: 'Think like an attacker, in legal labs and on your own system.',
    build: 'Login with short-lived tokens, and ownership checks on every endpoint.',
    break: 'Attack your own wallet: other people’s ids, negative amounts, races, injection, old tokens. Take apart an app you built yourself.',
    prove: 'A report with five findings. For each: the request, the impact, the fix, and a test that keeps it fixed.' },
  { name: 'Run it like it matters', goal: 'Know that it’s broken before your users tell you.',
    build: 'A pipeline with a canary and automatic rollback, a dashboard with the four signals, one SLO and one alert.',
    break: 'Hold a game day: a friend breaks something in secret, and you find it using only the dashboards.',
    prove: 'A blameless post-mortem, with the time it took to notice and the time it took to recover.' },
  { name: 'Design it and own it', goal: 'Turn a vague wish into a system you can defend.',
    build: 'A specification for the next feature, such as splitting a bill. Let an AI build it from your page alone, then review it.',
    break: 'Let two people attack your design for an hour with “and if it dies here?”',
    prove: 'Five designs explained out loud from a blank page, and three decision records you’d be happy to show a stranger.' },
];

// The core path, one line per stage.
export const ORDER = `
gap tap tcp tls http latency threads io
contract model tx iso race idem ledger index review
partial retry queueing lb cache repl log outbox limit
threat lab access inject xss crypto tokens oauth abuse mobile pinject
tests deliver observe pctl slo debug incident
method estimate ladder dbchoice shard cap trade spec dpay
`.trim().split(/\s+/);
