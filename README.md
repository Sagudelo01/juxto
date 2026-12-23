# Juxto

Juxto is a browser-only bench for evaluating AI answers. You write or import prompts, collect two
responses, compare them side by side, and grade them against a configurable rubric with written
justifications. You then review aggregate statistics and export the results.

Everything runs in the browser. There is no backend and no account. Your prompts, responses, and
ratings stay in your own browser storage, and model calls use your own API key against any
OpenAI-compatible endpoint, including a local Ollama server. A mock mode is included so the app can
be used without a key.

Live demo: https://sagudelo01.github.io/juxto/ (starts in mock mode, no key required)

![Juxto walkthrough](docs/demo.gif)

![Juxto statistics view](docs/screenshot.jpg)

## Features

- Side-by-side comparison of two responses, generated from a model or pasted by hand.
- Streaming generation against any OpenAI-compatible Chat Completions endpoint.
- Configurable rubrics with weighted criteria and custom score ranges.
- Prompt library with JSON and CSV import.
- Per-criterion scoring, a written justification, and an overall verdict.
- Statistics: verdict distribution and average scores per criterion.
- Export to JSONL, CSV, or a Markdown report.
- Mock mode for an offline demo, with a per-request rate limiter.
- Light and dark themes, English and Spanish, keyboard accessible, and respectful of
  `prefers-reduced-motion`.

## Data and privacy

Rubrics, prompts, and evaluations are stored locally in IndexedDB. Settings, including your API key,
are stored in `localStorage`. Nothing is sent anywhere except the model endpoint you configure.
Clearing your browser data removes everything.

## Configuration

Open the Settings tab to choose a provider and model:

- Mock: deterministic offline responses. Good for trying the app and for the demo.
- OpenAI-compatible: set the base URL, API key, and model name.

Examples of base URLs:

- OpenAI: `https://api.openai.com/v1`
- Ollama: `http://localhost:11434/v1`
- Other gateways that implement the Chat Completions API.

You can also set a requests-per-minute limit and a maximum number of concurrent requests; both feed
the built-in rate limiter.

## Development

Requirements: Node.js 22 or newer and npm 10 or newer.

```bash
npm install
npm start
```

The app is served at `http://localhost:4200/`.

## Scripts

- `npm start` — run the dev server
- `npm run build` — production build into `dist/juxto/browser`
- `npm test` — run unit tests (Vitest) in watch mode
- `npm run test:ci` — run unit tests once
- `npm run lint` — run ESLint
- `npm run typecheck` — type-check without emitting
- `npm run format` — format sources with Prettier

## Tech

Angular with standalone components, signals, strict TypeScript, and lazy-loaded routes. RxJS is used
for response streaming and the rate limiter. Styling is plain CSS with custom properties. Unit tests
run on Vitest, including an accessibility audit with axe-core.

## Deployment

The CI workflow lints, type-checks, tests, and builds on every push and pull request. On `main` it
also deploys to GitHub Pages. The build sets the base href to `/juxto/` and adds a `404.html` SPA
fallback so client-side routes resolve.

## License

MIT. See [LICENSE](LICENSE).
