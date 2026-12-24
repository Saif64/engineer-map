# Engineer map

Two visual maps of what an engineer needs beyond writing code.

| Map | About | Topics | Core path |
|---|---|---|---|
| **[Engineer map](https://saif64.github.io/engineer-map/)** | Networking, backend, data, distributed systems, system design, security, operations, AI and judgment | 89 | 53, around a small wallet service |
| **[Mobile engineer](https://saif64.github.io/engineer-map/mobile-engineer/)** | How phones work, smooth screens, concurrency, architecture, offline, security, quality, releases, system design, AI, and what’s under Flutter | 101 | 57, around the wallet’s phone app |

- **Map:** bold topics are the core path, dotted ones go deeper.
- **Lesson:** something to play with first, then an explanation, what AI usually gets wrong, a task, a self-test and sources. On the mobile map, every lesson teaches its whole topic on the page, with short animated films, a worked example and common mistakes.
- **Path:** the core topics in six stages, around one thing that you build, break, attack and run.

Neither map is a framework course. The mobile map puts Android and iOS side by side, and has one branch on how Flutter works inside. Progress stays in your browser, for both maps together. The phone button in the top bar makes a link that carries it to another device.

## Change something

Lessons are plain text in `content/` and `content/mobile/`, one file per branch. The first map’s path order is in `js/curriculum.js`. The mobile path is its map from top to bottom: the branch order in `js/curriculum-mobile.js`, then the topic order in each file. There's no build step: push to `main` and the site updates.

```bash
npm start
```

```bash
npm test
```

```bash
npm run links
```

`npm start` serves the page on port 8123, `npm test` checks the lessons and simulator logic, and `npm run links` also requests every reference.

The security topics are for learning. Only test systems you own, practice labs, or programs that invite you.

Icons: [Lucide](https://lucide.dev), ISC License (`icons.LICENSE`).
