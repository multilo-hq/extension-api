# Multilo extension API

This repository holds the types and manifest schema for building [Multilo](https://www.multilo.com/) extensions (`@multilo/extension-api` on npm), the extension templates, and the `@multilo/cli` publishing tool. Report problems in [multilo-hq/multilo](https://github.com/multilo-hq/multilo/issues). The full guide is at [docs.multilo.com/extensions/building](https://docs.multilo.com/extensions/building).

```sh
npm install --save-dev @multilo/extension-api
```

`@multilo/extension-api` — the types and manifest schema for authoring Multilo
desktop extensions. A Multilo extension runs inside the Multilo **extension
host** and programs against the global **`multilo`** API. Multilo's own first-party
extensions are built on this same API.

## Anatomy

An extension is two things:

1. **A manifest** (`manifest.json`, validated by
   [`extension-manifest.schema.json`](./extension-manifest.schema.json)) that
   declares identity, what it contributes, and when it activates.
2. **A module** (your `package.entryPoint`) that exports `activate(context)` and
   optionally `deactivate()`.

```ts
/// <reference types="@multilo/extension-api" />

export function activate(context: ExtensionContext): void {
  context.subscriptions.push(
    multilo.commands.registerCommand("acme.hello", () =>
      multilo.window.showMessage("info", "Hello from my extension!"),
    ),
  );
}

export function deactivate(): void {}
```

Everything you register goes on `context.subscriptions` so it is disposed when
your extension deactivates.

## Contribution points

Declare in the manifest under `contributes`:

- **`diagnostics`** — lint a document. Register a provider that returns
  offset-based `Diagnostic[]`; the host renders them (inline + Problems panel)
  and offers one-click fixes when you set `replacement`.
- **`commands`** — register handlers with `multilo.commands.registerCommand`;
  they appear in the extension's detail page and are invokable via
  `multilo.commands.executeCommand`.
- **`configuration`** — typed settings with defaults. Users edit them in the
  extension's Settings panel; read them with
  `multilo.workspace.getConfiguration().get(key, fallback)`.

## Activation events

Extensions are lazy by default. Use `activationEvents`:

- `onStartupFinished` — activate shortly after launch.
- `onLanguage:markdown` — when a matching document opens.
- `onCommand:<id>` — when one of your commands is invoked.
- `*` — eager (use sparingly).

## A diagnostic provider

```ts
multilo.languages.registerDiagnosticProvider(
  { languages: ["markdown", "plaintext"], filePatterns: ["*.md", "*.txt"] },
  {
    provideDiagnostics(doc) {
      const out: Diagnostic[] = [];
      for (const m of doc.getText().matchAll(/\bTODO\b/g)) {
        out.push({
          kind: "todo",
          offset: m.index ?? 0,
          length: m[0].length,
          message: "unresolved TODO.",
          severity: multilo.DiagnosticSeverity.Info,
          ruleId: "acme-todo",
          suggestion: "Resolve or remove before publishing.",
        });
      }
      return out;
    },
  },
);
```

## Speech (text-to-speech & dictation)

`multilo.speech` gives any extension a voice — text-to-speech read-aloud and
speech-to-text dictation — mediated by the host (it owns the microphone, the
voices and the active engine). Declare the **`speech.use`** permission.

```ts
// Read text aloud (resolves when finished).
await multilo.speech.speak("Your draft is ready.", { rate: 1.1 });

// List available voices (for a settings UI).
const voices = await multilo.speech.getVoices();

// Dictate — interim + final results stream as the user speaks.
const session = await multilo.speech.startDictation({ lang: "en-US" });
session.onResult((r) => { if (r.isFinal) console.log("heard:", r.transcript); });
// …when done
session.stop();
```

Microphone-backed dictation (`startDictation`) is privacy-sensitive, so it is
restricted to **trusted** (first-party / verified-publisher) extensions; TTS
(`speak`) is available to any extension with `speech.use`. A trusted, in-process
extension can even **supply the engine** with
`multilo.speech.registerProvider(provider)` (permission `speech.provide`) — for
example, to ship a higher-quality offline model.

## Connectors: network, secrets, editor & events

Four APIs let an extension integrate an external service and act on the user's
work. They are **sensitive**, so they require a **verified publisher** *and* the
**user's consent** (see *Permissions & trust* below). See the
[`connector`](./templates/connector) template for a working example.

```ts
// network — brokered HTTPS to ONLY the hosts you declared as `network.<host>`.
// The host re-validates every request, blocks private/loopback addresses,
// refuses redirects, and caps size + time. No raw sockets, no arbitrary URLs.
const res = await multilo.net.fetch("https://api.crossref.org/works/10.1/...");
if (res.ok) { const data = JSON.parse(res.body ?? "{}"); }

// secrets — encrypted, per-extension key/value (OS keychain). `secrets.use`.
await multilo.secrets.set("apiKey", token);
const key = await multilo.secrets.get("apiKey");

// editor — act on the active document. `editor.write`.
const sel = await multilo.editor.getSelection();
await multilo.editor.replaceSelection("…");
await multilo.editor.insert("…");
multilo.editor.setDecorations([{ startLine: 1, startColumn: 1, endLine: 1, endColumn: 9 }]);

// events — react to the app. `events.subscribe`. Each returns a Disposable.
context.subscriptions.push(multilo.events.onDidSaveDocument(() => { /* … */ }));
context.subscriptions.push(multilo.events.onDidChangeSelection((e) => { /* e.text */ }));
```

In a `web_worker` extension these calls cross into the host, so `net`, `secrets`, and
`editor` are **async** — `await` them.

## Permissions & trust

Extensions are **sandboxed** (Web Worker) and **deny-by-default**: the host only
honors an API call if the matching permission is declared in `permissions`
(e.g. `workspace.readText`, `diagnostics.provide`).

Capabilities fall into three tiers:

- **Open** — declared permission is enough (e.g. `workspace.readText`,
  `diagnostics.provide`, `commands.register`, `speech.use` TTS).
- **Sensitive** — `network.<host>`, `secrets.use`, `editor.write`,
  `events.subscribe`, `ai.invoke`, `workspace.write`/`workspace.context`. Granted
  only to a **verified publisher** *and* with the **user's consent**: the first
  time your extension uses one, the user sees a one-time Allow/Deny prompt (remembered
  per capability). A **community** (unverified) extension cannot use these at all,
  regardless of what it declares.
- **First-party only** — `process.spawn` / privileged native runtimes and
  project management. Never granted to third parties.

`network.<host>` is an **allow-list**: declare each host explicitly
(`network.api.crossref.org`); anything else is refused by the broker.

## Packaging & publishing

Use the [`@multilo/cli`](./cli) tool — it validates, packages, and submits for
review in one step:

```sh
npm install -g @multilo/cli
multilo login --token <token>
multilo publish
```

It zips your extension, computes the SHA-256, uploads the bytes, and submits the
manifest for automated scanning + human review. Approved packages are signed by
Multilo's marketplace key — you never handle signing keys.

Paid extension? Multilo doesn't process payments for third-party extensions —
declare your own `purchaseUrl` / `licenseUrl` in the manifest and handle billing
yourself. By publishing you agree to the
[Marketplace Creator Agreement](https://www.multilo.com/marketplace/agreement).

## Getting started

Copy a template and edit the manifest + `src/extension.ts`:

- [`templates/hello-world`](./templates/hello-world) — a command + a diagnostic
  provider (the minimal starting point).
- [`templates/connector`](./templates/connector) — network + secrets + editor +
  events tied together (look up a DOI, insert a citation).

See the full guide at <https://docs.multilo.com/extensions/building>.
