# Hello World — Multilo extension template

A minimal extension that contributes one command and a diagnostic provider that
flags `TODO` in Markdown/plaintext.

## Files

- `manifest.json` — identity + contributions + activation events. Validated by
  the [manifest schema](../../extension-manifest.schema.json) (the `$schema`
  line gives you autocomplete in most editors).
- `src/extension.ts` — exports `activate(context)` / `deactivate()` and programs
  against the global `multilo` API.
- `package.json` — the build script and the `@multilo/extension-api` and
  `typescript` dev dependencies.
- `tsconfig.json` — loads the `@multilo/extension-api` types and compiles to
  one CommonJS file, the format the extension host loads.

## Build

Copy this folder anywhere, then from inside it:

```sh
npm install
npm run build      # emits dist/extension.js (the manifest entryPoint)
```

## Try it

1. Build to produce `dist/extension.js`.
2. Install the CLI (`npm i -g @multilo/cli`) and sign in (`multilo login --token <token>`).
3. From this folder: `multilo validate`, then `multilo publish` to submit it for review.

See the full guide: <https://docs.multilo.com/extensions/building>.
