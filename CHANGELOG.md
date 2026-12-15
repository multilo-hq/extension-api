# Changelog

Changes to `@multilo/extension-api`, the types and manifest schema for Multilo extensions.

## 1.2.0 (2026-12-16)

The types, the manifest schema and the README now describe what the Multilo app does.

### Added

- **Permissions:** `ExtensionPermission`, one list of every permission the app checks, with its trust tier. The manifest schema now rejects unknown permissions (`network.<host>` is still any host), and the README has one permission table.
- **Agents:** `ExtensionAgentContribution` and `contributes.agents` in `ExtensionContributes`, matching the schema. The schema now requires a `prompt` or a `command` and lists the `fileTypes` values.
- **Manifest:** `purchaseUrl` and `licenseUrl` in `ExtensionManifest`.
- **Templates:** each template has a `package.json` with a `build` script, and its `tsconfig.json` loads `@multilo/extension-api` from npm, so a copied template builds with `npm install && npm run build`.

### Type changes that can break a build

The types now match what the app accepts, so code that relied on the old, looser or wrong types may need a change:

- `ExtensionManifest.permissions` is `ExtensionPermission[]` (was `string[]`); unknown names no longer type-check.
- `categories`, `keywords`, `icon`, `license`, `minAppVersion` and `permissions` in `ExtensionManifest` are optional; code that reads them must allow `undefined`.
- `TreeViewOptions.onBadge` is gone (see Removed).

### Changed

- **Permission names:** `workspace.write` and `process.spawn` were never checked by the app and are gone. Use `workspace.writeFiles` for writes; native execution is `runtime.execute`.
- **Trust tiers:** `runtime.execute`, `workspace.manageProjects` and `speech.provide` are first-party only (the docs said a verified publisher could use `runtime.execute`). The workspace file APIs, `workspace.context`, dictation, `window.openFile` and `window.createChatPanel` need a verified publisher and the user's consent.
- **Templates compile to CommonJS.** The app loads an extension's entry point as one CommonJS script; the templates used to emit ES modules, which do not load.
- **`ExtensionManifest`** requires the same fields as the schema: `categories`, `keywords`, `icon`, `license`, `minAppVersion` and `permissions` are optional.
- **Sandbox:** members that exist only for Multilo's own in-process extensions are marked *In-process only*: `multilo.storage`, `context.workspaceState`, `workspace.onDidChangeProject`, tree views, webview panels, custom editors, `window.withProgress` and `speech.registerProvider`. The README has a new "Where your extension runs" section, which also covers `getActiveText()` and `executeCommand` in the sandbox.
- **Activation events:** documented as the app handles them. A `web_worker` extension activates when it is installed and enabled, whatever `activationEvents` lists.
- **Network:** `network.<host>` reaches that host and its subdomains (the docs said the exact host only).
- **`commands.register`** is documented as listed on the install sheet but not checked at run time.

### Removed

- `TreeViewOptions.onBadge`. The app's own code never passes it, and tree views are not available in the sandbox.

## 1.1.0 (2026-12-15)

### Added

- **Tree views:** `multilo.window.createTreeView` and `registerTreeDataProvider`, with `TreeDataProvider`, `TreeItem`, `TreeView` and `TreeViewOptions`: collapsible items, checkboxes, badges, inline editing, drag and drop, and an in-place "add an item" row (`quickAdd`).
- **Editor:** `MultiloEditor` with `getSelection`, `replaceSelection`, `insert`, `setDecorations` and `clearDecorations` (`EditorDecorationRange`).
- **Storage:** `MultiloStorage` with `private` and `public` scopes, a per-project `WorkspaceMemento`, and `roots()`.
- **Secrets:** `MultiloSecrets` for storing tokens securely.
- **Network:** `MultiloNet.fetch` (`MultiloFetchOptions`, `MultiloFetchResponse`) for permissioned HTTP requests.
- **Events:** `MultiloEvents` (`onDidOpenDocument`, `onDidSaveDocument`, `onDidChangeSelection`, `onDidReceiveAiResponse`) and `workspace.onDidChangeProject`.
- **Manifest:** `contributes.agents` (contribute an agent with its prompt, command, file types and icon) and `contributes.viewsWelcome` (content shown in an empty view).

## 1.0.0

First release: the `multilo` API types, the manifest JSON schema, and the Hello World and Connector templates.
