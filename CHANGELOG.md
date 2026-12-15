# Changelog

Changes to `@multilo/extension-api`, the types and manifest schema for Multilo extensions.

## 1.1.0 (2026-12-15)

### Added

- **Tree views:** `multilo.window.createTreeView` and `registerTreeDataProvider`, with `TreeDataProvider`, `TreeItem`, `TreeView` and `TreeViewOptions`: collapsible items, checkboxes, badges, inline editing, drag and drop, and an in-place "add an item" row (`quickAdd`).
- **Editor:** `MultiloEditor` with `getSelection`, `replaceSelection`, `insert`, `setDecorations` and `clearDecorations` (`EditorDecorationRange`).
- **Storage:** `MultiloStorage` with `private` and `public` scopes, a per-project `WorkspaceMemento`, and `roots()`.
- **Secrets:** `MultiloSecrets` for storing tokens securely.
- **Network:** `MultiloNet.fetch` (`MultiloFetchOptions`, `MultiloFetchResponse`) for permissioned HTTP requests.
- **Events:** `MultiloEvents`, including `onDidOpenDocument`, `onDidSaveDocument`, `onDidChangeProject` and `onDidReceiveAiResponse`.
- **Manifest:** `contributes.agents` (contribute an agent with its prompt, command, file types and icon) and `contributes.viewsWelcome` (content shown in an empty view).

## 1.0.0

First release: the `multilo` API types, the manifest JSON schema, and the Hello World and Connector templates.
