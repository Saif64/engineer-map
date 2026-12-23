# Engineer map

A visual map of what an engineer needs beyond writing code: networking, backend, data, distributed systems, system design, security, operations, working with AI, and judgment.

**Open it: https://saif64.github.io/engineer-map/**

- **Map:** 89 topics in ten branches. Bold topics are the core path, dotted ones go deeper.
- **Lesson:** something to play with first, then a short explanation, what AI usually gets wrong, a task, a self-test and sources.
- **Path:** the 53 core topics in six stages, around one small wallet service that you build, break, attack and run.

No framework or language is taught. Progress stays in your browser. The phone button in the top bar makes a link that carries it to another device.

## Change something

Lessons are plain text in `content/`, one file per branch. The order of the core path is in `js/curriculum.js`. There's no build step: push to `main` and the site updates.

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
