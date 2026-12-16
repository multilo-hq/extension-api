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

The module is loaded as a single CommonJS script: compile to one file with
`"module": "CommonJS"` (the templates do) and bundle any dependencies into it.

## Where your extension runs

Every third-party extension runs in the **`web_worker`
sandbox**: a Web Worker with no DOM, no Node and no direct network, where every
call to the app goes through the host and its permission checks. Set
`"runtime": "web_worker"` in the manifest; the CLI refuses anything else.

A few parts of the API exist only for Multilo's own first-party extensions, which
run inside the app. They are marked *In-process only* in the types and are
missing in the sandbox:

- `multilo.storage`, `context.workspaceState` and `workspace.onDidChangeProject`
- `window.createTreeView` and `window.registerTreeDataProvider`
- `window.createWebviewPanel` and `window.registerCustomEditorProvider`
- `window.withProgress`
- `speech.registerProvider` (a no-op in the sandbox)

In the sandbox, `commands.executeCommand` runs only your own commands, a
status-bar item's `command` must be a command id string, and
`workspace.getActiveText()` returns the text of the last document your
diagnostic provider was given (`""` until it has run, and always `""` without
`diagnostics.provide` and `workspace.readText`).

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
- **`agents`** — entries in the Agents list. Each needs `id`, `title`,
  `description` and either a `prompt` (run by the app's own model) or a
  `command` (one of your contributed commands, run when the agent is started;
  when both are set the command runs). `fileTypes` limits it to some kinds of
  file (`markdown`, `pdf`, `word`, `data`, `slides`, `image`).

## Activation events

A `web_worker` extension is activated as soon as it is installed and enabled,
and stays active until it is disabled or removed. Keep `activate` quick: register
your providers and commands, and do heavy work only when they are called.

`activationEvents` does not change that. Multilo's own in-process extensions
also activate on `onCommand:<id>`, when that command runs. Other values, such as
`*`, `onStartupFinished`, `onLanguage:<id>` (e.g. `onLanguage:markdown`) and
`onDocument:<pattern>` (e.g. `onDocument:*.md`), are accepted and have no
effect.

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

Microphone-backed dictation (`startDictation`) is privacy-sensitive: beyond
`speech.use` it needs a **verified publisher** and the **user's consent**, like
the other Sensitive capabilities below. TTS (`speak`) is available to any
extension with `speech.use`. Supplying the engine itself
(`multilo.speech.registerProvider`, permission `speech.provide`) is reserved for
Multilo's own in-process extensions.

## Connectors: network, secrets, editor & events

Four APIs let an extension integrate an external service and act on the user's
work. They are **Sensitive**, so they require a **verified publisher** *and* the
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

Extensions are **deny-by-default**: the host honors an API call only if the
matching permission is declared in `permissions`. (`commands.register` is the
exception: it is listed on the install sheet but not checked at run time.
Declare it whenever you register a command.) Some permissions also need a
**trust tier**, which Multilo gives the publisher: **community** (any
publisher), **verified publisher** (a publisher who has proved they own their
domain at [multilo.com/marketplace/manage](https://www.multilo.com/marketplace/manage)),
or **first-party** (Multilo itself).

| Permission | What it allows | Tier |
|---|---|---|
| `commands.register` | Register command handlers | Open |
| `diagnostics.provide` | Register a diagnostic provider | Open |
| `languages.provide` | Register completion, hover and code-action providers | Open |
| `workspace.readText` | The text of the document your providers are given, and `workspace.getActiveText()` | Open |
| `workspace.activeFile` | The open document's project-relative path, never its contents | Open |
| `speech.use` | Text-to-speech, voices, speech state (dictation and `setEnabled` need Sensitive) | Open |
| `ai.invoke` | Multilo's model, billed to the user | Sensitive |
| `network.<host>` | HTTPS to that host and its subdomains | Sensitive |
| `secrets.use` | The encrypted per-extension secret store | Sensitive |
| `editor.write` | Read the selection and edit the active document | Sensitive |
| `events.subscribe` | App events: open (the file's path), save, selection (the selected text), AI response | Sensitive |
| `workspace.readFiles` | Read files anywhere in the open project, and document text from the user's library sources | Sensitive |
| `workspace.writeFiles` | Write and delete files under `.multilo/` and `Multilo/` in the project | Sensitive |
| `workspace.context` | The open project's name, recent files and library sources | Sensitive |
| `runtime.execute` | `multilo.runtime`: run Node scripts in the extension's own storage | First-party only |
| `workspace.manageProjects` | List and switch the user's projects | First-party only |
| `speech.provide` | Supply a speech engine | First-party only |

- **Open** — declaring the permission is enough, at any tier.
- **Sensitive** — a **verified publisher** only, and only after the user has
  accepted the extension's permissions when installing it. `ai.invoke`,
  `network.<host>`, `secrets.use` and `editor.write` (for edits) also ask the
  user once, the first time they are used. Allow or Deny is remembered per
  capability until the extension is uninstalled or the user clears extension
  permissions in Settings; a prompt that is closed counts
  as a no until the app restarts. A community publisher is refused, whatever it declares.
- **First-party only** — never granted to a third-party extension, verified or
  not.

Two window calls need no permission but are Sensitive-tier:
`window.createChatPanel` (others get an inert handle) and `window.openFile`.

`network.<host>` is an **allow-list**: declare each host explicitly
(`network.api.crossref.org`); that host and its subdomains are reachable, and
anything else is refused by the broker.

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

Copy a template folder, then from inside it run `npm install` and
`npm run build` (it compiles `src/extension.ts` to `dist/extension.js`, the
manifest's `entryPoint`). Edit the manifest and `src/extension.ts` from there:

- [`templates/hello-world`](./templates/hello-world) — a command + a diagnostic
  provider (the minimal starting point).
- [`templates/connector`](./templates/connector) — network + secrets + editor +
  events tied together (look up a DOI, insert a citation).

See the full guide at <https://docs.multilo.com/extensions/building>.
