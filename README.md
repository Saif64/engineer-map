# Engineer map

Three visual maps of what an engineer needs beyond writing code.

| Map | About | Topics | Core path |
|---|---|---|---|
| **[Engineer map](https://saif64.github.io/engineer-map/)** | Networking, backend, data, distributed systems, system design, security, operations, AI and judgment | 89 | 53, around a small wallet service |
| **[Mobile engineer](https://saif64.github.io/engineer-map/mobile-engineer/)** | How phones work, smooth screens, concurrency, architecture, offline, security, quality, releases, system design, AI, and what’s under Flutter | 101 | 57, around the wallet’s phone app |
| **[Security Lab](https://saif64.github.io/engineer-map/security-engineer/)** | Ethical testing and defense with a fictional wallet, from scope to a final incident report | 60 | 60 rooms in 12 modules |

- **Map:** a tree of every topic. Numbered topics are the core path, the others are optional. Tap one to see what it's about and open its lesson.
- **List:** the same topics in order, in stages. Each stage ends with something to build, break and prove.
- **Lesson:** one page in reading order, with a list of its sections at the top (beside the lesson on wide screens), numbered picture stories, things to play with and quick questions. Then what AI usually gets wrong, a task, a self-test and sources. On the mobile map, every lesson teaches its whole topic on the page, with a worked example and common mistakes.
- **Security Lab** has a guided trace and a fictional evidence exercise in every room. Choose **Start room 01** on the overview. Use the hints or the walkthrough after an incorrect answer. In rooms with a control simulator, keep the legitimate cases working while blocking unsafe cases. Each room saves its completion level. Individual answers and switches reset when you leave the room.

The mobile map puts Android and iOS side by side, and has one branch on how Flutter works inside. Progress stays in your browser, for all three maps together. The phone button in the top bar makes a link that carries it to another device.

## Change something

Lessons are plain text in `content/`, `content/mobile/` and `content/security/`, one file per branch. The first map’s path order is in `js/curriculum.js`. The mobile and security paths use the branch order in `js/curriculum-mobile.js` and `js/curriculum-security.js` respectively, then the topic order in each file. There's no build step: push to `main` and the site updates.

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

The Security Lab exercises run entirely in your browser using supplied data. No live targets, external accounts or virtual machines are required. Use written authorization and a defined scope for any real assessment. Keep private material out of public learning examples.

Icons: [Lucide](https://lucide.dev), ISC License (`icons.LICENSE`).
