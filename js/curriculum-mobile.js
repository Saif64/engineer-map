// The mobile map: its texts, branches in map order, and the six stages of the core path.
export const MAP = {
  name: 'Mobile engineer', dir: 'content/mobile/', project: 'The wallet app',
  title: 'One phone app, six rounds',
  intro: 'You build one app the whole way through: the phone side of a tiny wallet. It has to stay smooth, work without a network, survive an attacker who owns the phone, and ship to people you can’t reach afterwards. Use any toolkit and a fake server. Let AI type if you like, but you decide, you predict and you prove.',
  other: { href: '../', name: 'Engineer map', line: 'The server side of the same wallet, and everything behind it, is on the first map:' },
};

export const BRANCHES = [
  { id: 'os', name: 'How a phone works', icon: 'smartphone', hue: 50, side: 'left' },
  { id: 'render', name: 'Pixels & smoothness', icon: 'gauge', hue: 350, side: 'left' },
  { id: 'concurrency', name: 'Doing things at once', icon: 'git-branch', hue: 180, side: 'left' },
  { id: 'architecture', name: 'App architecture', icon: 'layers', hue: 155, side: 'left' },
  { id: 'flutter', name: 'Under Flutter', icon: 'feather', hue: 235, side: 'left' },
  { id: 'ai', name: 'Staying ahead of AI', icon: 'bot', hue: 325, side: 'left' },
  { id: 'offline', name: 'Offline & data', icon: 'hard-drive', hue: 265, side: 'right' },
  { id: 'network', name: 'Network in a pocket', icon: 'wifi', hue: 205, side: 'right' },
  { id: 'security', name: 'Security & hacking', icon: 'shield', hue: 20, side: 'right' },
  { id: 'quality', name: 'Quality for real people', icon: 'users', hue: 125, side: 'right' },
  { id: 'shipping', name: 'Shipping & running', icon: 'rocket', hue: 85, side: 'right' },
  { id: 'design', name: 'Mobile system design', icon: 'pencil-ruler', hue: 295, side: 'right' },
];

export const STAGES = [
  { name: 'Know the machine', goal: 'See what the phone does between a tap on your icon and a screen someone can use.',
    build: 'The wallet’s first screen: a balance and a list of payments, from a fake server on your laptop.',
    break: 'Block the main thread for two seconds while a finger scrolls. Then let the system kill the app in the background while a form is half filled.',
    prove: 'A drawing of a cold start with your own measured times on it, from the tap to the first useful screen.' },
  { name: 'Smooth and in shape', goal: 'Keep frames on time and state in one place while the app grows.',
    build: 'Search, a list of 5,000 payments with pictures, and a send-money form. Every piece of state has one owner.',
    break: 'Feed it 12-megapixel pictures. Make old search answers arrive last. Leave the screen in the middle of a request, 50 times.',
    prove: 'A trace from a cheap phone, before and after, with the slow frames counted and their cause named.' },
  { name: 'Work without a network', goal: 'Stay useful in a lift, in a tunnel and on the last 3% of battery.',
    build: 'A local database that feeds every screen, an outbox for payments, sync in the background, and a push that only says “something changed”.',
    break: 'Switch to airplane mode in the middle of a payment. Kill the app before the answer arrives. Edit one contact on two phones. Upgrade from a version three releases old.',
    prove: 'A test with a fake clock and a fake network: each payment lands exactly once, in whatever order things fail.' },
  { name: 'Attack the phone', goal: 'Take your own app apart, then move the trust to where it holds.',
    build: 'Login through the system browser, a key that never leaves the phone’s hardware, and a fingerprint before money moves.',
    break: 'Unpack your own release build, read its traffic, hook its fingerprint check, and open its screens from another app.',
    prove: 'A report against OWASP MASVS with five findings. For each: the real impact, and the server rule that makes it harmless.' },
  { name: 'Ship what you can’t take back', goal: 'Reach thousands of different phones with a version you can never fully recall.',
    build: 'A release pipeline, a staged rollout, a kill switch for payments, and crash reports that point to a line.',
    break: 'Give testers a version that crashes on one Android version. Then use the app with a screen reader, with the largest text, and on a cheap phone.',
    prove: 'A one-page incident note: who got the bad version, how many were hit, and how long until they were safe.' },
  { name: 'Design it and own it', goal: 'Defend a mobile design, direct an AI to build it, and answer for the result.',
    build: 'A specification for splitting a bill between phones that may be offline. Let an AI build it from that page alone, then review it.',
    break: 'Let someone attack your design for an hour: “and now the battery dies”, “and now there are two phones”.',
    prove: 'Four designs explained out loud from a blank page, and one real improvement with the number that shows it.' },
];

// The core path, one line per stage.
export const ORDER = `
mgap mproc mlife mdeath mmem mmain mframe mstart
mstate mflow merr mlayers mloop mcancel mstale mlist mimage ftree fpipe mprofile mairev
mradio mstore mcache moff mretry mconf mmig mbg mpush
mmodel mlab mrev mhook mkeys mleak mtoken mpin mlink mweb mattest
mtest mfake mdevice ma11y msign mrelease mflag mcompat mcrash mvitals
mmethod mdpay mdfeed mdchat maispec mown
`.trim().split(/\s+/);
