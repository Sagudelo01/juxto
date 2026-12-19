# Juxto

Juxto is a browser-only bench for evaluating AI answers. You write or import prompts, collect two
responses (from two models or pasted by hand), compare them side by side, and grade them against a
configurable rubric with written justifications. Then you review statistics and export the results.

Everything runs in the browser. There is no backend and no account. Your prompts, responses, and
ratings stay in your own browser storage, and model calls use your own API key against any
OpenAI-compatible endpoint, including a local Ollama server. A mock mode is included so the app can
be tried without a key.

## Status

Early development. The project is being built in phases; this is the scaffold with the application
shell, routing, and continuous integration in place.

## Requirements

- Node.js 22 or newer
- npm 10 or newer

## Development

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

Angular with standalone components, signals, strict TypeScript, and lazy-loaded routes. Styling uses
plain CSS custom properties with a light and dark theme that respects `prefers-reduced-motion`.

## Deployment

The CI workflow builds the app and deploys it to GitHub Pages on every push to `main`. The build
sets the base href to `/juxto/` and adds a `404.html` SPA fallback so client-side routes resolve.

## License

MIT. See [LICENSE](LICENSE).
