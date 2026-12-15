// @multilo/extension-api — type definitions for building Multilo extensions.
// ------------------------------------------------------------------
// A Multilo extension is a JavaScript module that exports `activate(context)`
// (and optionally `deactivate()`). It runs inside the Multilo extension host
// and programs against the global `multilo` API.
//
// Add this package to your tsconfig `types` (or `include` the file) to get the
// `multilo` global, `ExtensionContext`, and the diagnostic types in scope. The
// manifest interfaces are also exported for tooling (`import type { ... }`).
//
// Where your extension runs: every third-party extension runs in the
// `web_worker` sandbox. A few members below are marked "In-process only": they
// exist only for Multilo's own first-party extensions, which run inside the app,
// and are missing in the sandbox. Each member's comment names the
// permission it needs and the trust tier that may use it (see `ExtensionPermission`).

// ---------- manifest (also described by extension-manifest.schema.json) ----------

export type ExtensionRuntime =
  | "web_worker"
  | "node"
  | "language_server"
  | "remote_service"
  | "first_party";

export type ExtensionCapabilityKind =
  | "diagnostics"
  | "commands"
  | "views"
  | "formatters";

export type ExtensionDiagnosticKind =
  | "spelling"
  | "repeatedWord"
  | "grammarPhrase"
  | "spacing"
  | "style"
  | "passiveVoice"
  | "longSentence"
  | "markdownStructure"
  | "inclusiveLanguage"
  | "readability"
  | "linkCheck"
  | "citation";

/**
 * A permission an extension declares in `manifest.permissions`. The host refuses
 * a call whose permission is not declared (`commands.register` is listed on the
 * install sheet but not checked at run time). Some permissions also need a trust
 * tier, which Multilo assigns to the publisher (you cannot declare it):
 *
 * Open: any extension that declares the permission.
 * - `commands.register` — register command handlers.
 * - `diagnostics.provide` — register a diagnostic provider.
 * - `languages.provide` — register completion, hover and code-action providers.
 * - `workspace.readText` — the text of the document your providers are given,
 *   and `workspace.getActiveText()`. Without it they get empty text.
 * - `workspace.activeFile` — the open document's project-relative path only,
 *   never its contents.
 * - `speech.use` — text-to-speech, voices and speech state. Dictation and
 *   `setEnabled` also need the Sensitive tier.
 *
 * Sensitive: a verified publisher only, and only after the user has accepted the
 * extension's permissions at install. `network.<host>`, `secrets.use`,
 * `editor.write` (for writes) and `ai.invoke` also ask the user once, the first
 * time they are used. A community (unverified) publisher is refused whatever it
 * declares.
 * - `ai.invoke` — Multilo's model, billed to the user.
 * - `network.<host>` — HTTPS to that host and its subdomains, e.g.
 *   `network.api.crossref.org`.
 * - `secrets.use` — the encrypted per-extension secret store.
 * - `editor.write` — read the selection and edit the active document.
 * - `events.subscribe` — app events (open, save, selection, AI response).
 * - `workspace.readFiles` — read files anywhere in the open project.
 * - `workspace.writeFiles` — write files under `.multilo/` and `Multilo/` only.
 * - `workspace.context` — the open project's name, recent files and library sources.
 *
 * First-party only: Multilo's own extensions. Never granted to a third-party
 * extension, verified or not.
 * - `runtime.execute` — `multilo.runtime` (run Node scripts in the extension's storage).
 * - `workspace.manageProjects` — list and switch the user's projects.
 * - `speech.provide` — supply a speech engine (in-process only).
 */
export type ExtensionPermission =
  | "commands.register"
  | "diagnostics.provide"
  | "languages.provide"
  | "workspace.readText"
  | "workspace.activeFile"
  | "speech.use"
  | "ai.invoke"
  | `network.${string}`
  | "secrets.use"
  | "editor.write"
  | "events.subscribe"
  | "workspace.readFiles"
  | "workspace.writeFiles"
  | "workspace.context"
  | "runtime.execute"
  | "workspace.manageProjects"
  | "speech.provide";

/** The file group an agent works on, from the open tab's file extension:
 *  markdown (.md, .markdown, .txt), pdf, word (.docx, .doc), data (.xlsx, .xls,
 *  .csv, .tsv, .json), slides (.pptx, .ppt), image (.png, .jpg, .jpeg, .gif,
 *  .webp, .bmp). */
export type ExtensionAgentFileType =
  | "markdown"
  | "pdf"
  | "word"
  | "data"
  | "slides"
  | "image";

/**
 * An agent added to the Agents list. It needs `id`, `title`, `description`, and
 * either a `prompt` (run by the app's own model) or a `command` (one of your
 * contributed commands, run when the agent is started; when both are set the
 * command runs). An entry with neither, or whose id is already taken by a
 * built-in agent, is not shown.
 */
export interface ExtensionAgentContribution {
  id: string;
  title: string;
  description: string;
  /** Agents-list category id: "research" | "formatting" | "citations" |
   *  "editing" | "structure" | "translation" | "math" | "utility" (the default). */
  category?: string;
  /** Lucide icon name. Defaults to "puzzle". */
  icon?: string;
  /** Extra search terms for the Agents list. */
  keywords?: string[];
  /** Instructions for the app's model. Required unless `command` is set. */
  prompt?: string;
  /** A command id you registered. Required unless `prompt` is set. */
  command?: string;
  /** The agent runs on its own over several steps rather than in one pass. */
  autonomous?: boolean;
  /** File groups the agent works on. When a file of another group is open the
   *  agent is hidden; when no file, or a file outside every group, is open it is
   *  shown but cannot be run. Omit to allow every file. */
  fileTypes?: ExtensionAgentFileType[];
}

export interface ExtensionCommandContribution {
  command: string;
  title: string;
  category?: string;
  icon?: string;
}

export interface ExtensionConfigurationProperty {
  type: "string" | "number" | "boolean" | "array" | "object";
  default?: unknown;
  description?: string;
  enum?: unknown[];
  minimum?: number;
  maximum?: number;
}

export interface ExtensionConfigurationContribution {
  title?: string;
  properties: Record<string, ExtensionConfigurationProperty>;
}

export interface ExtensionDiagnosticsContribution {
  languages: string[];
  filePatterns: string[];
  diagnosticKinds: ExtensionDiagnosticKind[];
}

export interface ExtensionCustomEditorContribution {
  viewType: string;
  displayName: string;
  filePatterns: string[];
}

export interface ExtensionViewContribution {
  id: string;
  title: string;
  /** Lucide icon name for the bar entry. */
  icon?: string;
  /**
   * Where the view's row and pane appear.
   *
   * - `"rightBar"` — a row on the right bar that opens a pane in the right
   *   sidebar.
   * - `"sidebar"` (the default when omitted) — the same placement as
   *   `"rightBar"`.
   * - `"panel"` — reserved for future use; use `"rightBar"`.
   */
  location?: "sidebar" | "rightBar" | "panel";
  /** Command run when the view is activated — this is what mounts your UI into
   *  the pane the host gives you (see `multilo.window.createChatPanel`). */
  command?: string;
}

export interface ExtensionFileTypeContribution {
  id: string;
  extensions: string[];
  mimeTypes?: string[];
  icon?: string;
}

export interface ExtensionKeybindingContribution {
  command: string;
  key: string;
  mac?: string;
  when?: string;
}

export interface ExtensionViewsWelcomeContribution {
  /** The view id this empty state belongs to. */
  view: string;
  /** Restricted markdown: plain text lines and `[label](command:id)` links,
   *  which render as buttons. NOT a full markdown renderer — the grammar is
   *  deliberately tiny because this content comes from an extension. */
  contents: string;
  when?: string;
}

export interface ExtensionMenuContribution {
  /** Where the item appears. Supported today:
   *  - `chat/toolbar`, `documentViewer/title` — app toolbars
   *  - `view/title` — a button in your view's header
   *  - `view/item/context` — a right-click action on a tree row, matched with
   *    `when: "viewItem == <your contextValue>"` */
  menu: string;
  command: string;
  group?: string;
  when?: string;
}

export interface ExtensionContributes {
  commands?: ExtensionCommandContribution[];
  configuration?: ExtensionConfigurationContribution[];
  diagnostics?: ExtensionDiagnosticsContribution[];
  customEditors?: ExtensionCustomEditorContribution[];
  views?: ExtensionViewContribution[];
  fileTypes?: ExtensionFileTypeContribution[];
  keybindings?: ExtensionKeybindingContribution[];
  menus?: ExtensionMenuContribution[];
  viewsWelcome?: ExtensionViewsWelcomeContribution[];
  agents?: ExtensionAgentContribution[];
}

export interface ExtensionPackage {
  /** Path (within the package) of the module exporting `activate`. */
  entryPoint: string;
  /** HTTPS URL the desktop app downloads the package from. */
  packageUrl?: string;
  /** Hex SHA-256 of the package — mandatory before the app will install it. */
  packageSha256?: string;
  packageSizeKb: number;
}

export interface ExtensionManifest {
  manifestVersion: 1;
  extensionId: string;
  publisher: string;
  name: string;
  displayName: string;
  description: string;
  version: string;
  categories?: string[];
  keywords?: string[];
  /** Lucide icon name (used when there is no `iconUrl`). */
  icon?: string;
  /** Uploaded logo / profile image URL; overrides `icon` in the marketplace. */
  iconUrl?: string;
  /** Gallery images for the marketplace detail page. */
  screenshots?: Array<{ url: string; caption?: string }>;
  /** Path within the package to a markdown long-description (e.g. README.md). */
  readme?: string;
  /** Path within the package to a markdown changelog (e.g. CHANGELOG.md). */
  changelog?: string;
  /** Pricing flag shown in the gallery. */
  pricing?: "free" | "paid" | "freemium";
  /** Optional hex accent color for the detail-page header. */
  bannerColor?: string;
  /** Inline marketplace long-description in markdown, rendered on the detail page.
   *  Distinct from `readme`, which is a path inside the package zip. */
  readmeMarkdown?: string;
  /** Platform / compatibility labels shown as a "Works with" line, e.g.
   *  ["Windows", "macOS", "Linux"]. */
  worksWith?: string[];
  license?: string;
  minAppVersion?: string;
  /** Third-party extensions must use "web_worker" (the CLI refuses anything
   *  else). The other values are for Multilo's own extensions. */
  runtime: ExtensionRuntime;
  package: ExtensionPackage;
  capabilities: Array<{
    kind: ExtensionCapabilityKind;
    title: string;
    languages: string[];
    filePatterns: string[];
    diagnosticKinds?: ExtensionDiagnosticKind[];
  }>;
  /** See `ExtensionPermission`. Omit or leave empty when you need none. */
  permissions?: ExtensionPermission[];
  /** Creator-owned page where users buy a license (Multilo does not process
   *  payments for third-party extensions). */
  purchaseUrl?: string;
  /** Creator-owned page with the extension's license terms. */
  licenseUrl?: string;
  homepageUrl?: string;
  repositoryUrl?: string;
  /**
   * A `web_worker` extension is activated as soon as it is installed and
   * enabled, whatever this lists. Multilo's own in-process extensions also
   * activate on "onCommand:<id>" (when that command runs). Other values, such as
   * "*", "onStartupFinished", "onLanguage:<id>" and "onDocument:<pattern>", are
   * accepted and have no effect.
   */
  activationEvents?: string[];
  engines?: { multilo: string };
  contributes?: ExtensionContributes;
}

// ---------- runtime API (global) ----------

declare global {
  /** The API object injected into every running extension. */
  const multilo: MultiloApi;

  interface MultiloApi {
    /** API version, e.g. "1.0.0". */
    readonly version: string;
    /** The id of the running extension. */
    readonly extensionId: string;
    readonly DiagnosticSeverity: DiagnosticSeverityEnum;
    readonly languages: MultiloLanguages;
    readonly commands: MultiloCommands;
    /** This extension's own per-project storage. No permission required.
     *  In-process only. */
    readonly storage: MultiloStorage;
    readonly workspace: MultiloWorkspace;
    readonly window: MultiloWindow;
    /** Multilo's own model (needs `ai.invoke`; verified publisher + user consent). */
    readonly ai: MultiloAi;
    /** Text-to-speech + speech-to-text, host-mediated (needs `speech.use`;
     *  dictation also needs a verified publisher + user consent; provider
     *  registration needs `speech.provide`, first-party and in-process only). */
    readonly speech: MultiloSpeech;
    /** Native execution — provision a runtime, install deps, run Node scripts
     *  confined to the extension's own storage (needs `runtime.execute`;
     *  first-party only). */
    readonly runtime: MultiloRuntime;
    /** Brokered HTTPS fetch to manifest-declared hosts only (needs `network.<host>`
     *  + a verified publisher + user consent). */
    readonly net: MultiloNet;
    /** Encrypted per-extension credential store (needs `secrets.use` + verified +
     *  consent). */
    readonly secrets: MultiloSecrets;
    /** Act on the active document — selection / insert / replace / decorations
     *  (needs `editor.write` + verified + consent). */
    readonly editor: MultiloEditor;
    /** Subscribe to app events: document open/save, selection, AI response
     *  (needs `events.subscribe` + verified + consent). */
    readonly events: MultiloEvents;
  }

  /** Brokered network — only the hosts declared via `network.<host>` permissions
   *  are reachable; the host re-validates + SSRF-guards; redirects are refused. */
  interface MultiloNet {
    fetch(url: string, options?: MultiloFetchOptions): Promise<MultiloFetchResponse>;
  }
  interface MultiloFetchOptions {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD';
    headers?: Record<string, string>;
    /** Request body (string). Ignored for GET/HEAD. */
    body?: string;
    /** Response-size cap in bytes (host clamps to its maximum). */
    maxBytes?: number;
    /** Timeout in ms (host clamps to its maximum). */
    timeoutMs?: number;
  }
  interface MultiloFetchResponse {
    ok: boolean;
    status?: number;
    headers?: Record<string, string>;
    body?: string;
    /** Present when ok=false: 'host_not_allowed' | 'https_only' | 'timeout' | … */
    error?: string;
  }

  /** Encrypted per-extension key/value secret store (OS-keychain backed). */
  interface MultiloSecrets {
    get(key: string): Promise<string | null>;
    set(key: string, value: string): Promise<boolean>;
    delete(key: string): Promise<boolean>;
    keys(): Promise<string[]>;
  }

  /** Edit the ACTIVE document. In a worker extension every method returns a Promise. */
  interface MultiloEditor {
    getSelection(): { text: string } | null | Promise<{ text: string } | null>;
    replaceSelection(text: string): Promise<boolean>;
    insert(text: string): Promise<boolean>;
    setDecorations(ranges: EditorDecorationRange[]): boolean | Promise<boolean>;
    clearDecorations(): boolean | Promise<boolean>;
  }
  interface EditorDecorationRange {
    startLine: number;
    startColumn: number;
    endLine: number;
    endColumn: number;
  }

  /** App-event hooks. Each returns a Disposable; payloads carry metadata only. */
  interface MultiloEvents {
    onDidOpenDocument(cb: (e: { path: string }) => void): Disposable;
    onDidSaveDocument(cb: () => void): Disposable;
    onDidChangeSelection(cb: (e: { text: string }) => void): Disposable;
    onDidReceiveAiResponse(cb: (e: { model: string; purpose: string }) => void): Disposable;
  }

  /** Numeric severity levels. */
  interface DiagnosticSeverityEnum {
    readonly Hint: 1;
    readonly Info: 2;
    readonly Warning: 4;
    readonly Error: 8;
  }

  interface Disposable {
    dispose(): void;
  }

  interface Memento {
    get<T = unknown>(key: string, fallback?: T): T;
    update(key: string, value: unknown): void;
  }

  /** Passed to `activate`; dispose-tracking + per-extension persisted state. */
  interface ExtensionContext {
    readonly extensionId: string;
    /** Push Disposables here; they are cleaned up on deactivate. */
    readonly subscriptions: Disposable[];
    /** Key/value state shared across ALL projects. */
    readonly globalState: Memento;
    /** Key/value state scoped to the OPEN PROJECT — the same key holds a
     *  different value in a different project. Stored in your extension's
     *  private storage for that project. In-process only: undefined in the
     *  `web_worker` sandbox. */
    readonly workspaceState: WorkspaceMemento;
  }

  interface WorkspaceMemento extends Memento {
    /** Resolves once the on-disk state has been read. `get` returns the fallback
     *  until then, so await this if you need real values during `activate`. */
    whenReady(): Promise<void>;
  }

  /** Where a storage call reads and writes.
   *  - `private` → `.multilo/ext/<extensionId>/` — gitignored. State, caches,
   *    anything the user should not have to see or keep.
   *  - `public`  → `Multilo/<extensionId>/` — user-visible and version
   *    controllable. Artifacts the researcher should be able to open and diff. */
  type StorageScope = "private" | "public";

  /**
   * Your extension's OWN sandbox inside the open project.
   *
   * In-process only: `multilo.storage` is not available in the `web_worker`
   * sandbox. Where it is available it needs no permission, because every path
   * is rebuilt host-side from your extension id and confined to your own
   * subtree. Reads are confined too, so this is storage, not a permission-free
   * way to read the project. For anything wider, see `multilo.workspace`.
   *
   * Directories are keyed by extension ID rather than display name: an id is
   * unique by construction, so one extension cannot claim another's folder.
   */
  interface MultiloStorage {
    /** Read a UTF-8 file. Rejects if missing. */
    readFile(relPath: string, scope?: StorageScope): Promise<string>;
    /** Create or overwrite a UTF-8 file (parent dirs auto-created). */
    writeFile(relPath: string, content: string, scope?: StorageScope): Promise<void>;
    /** Shallow listing. An absent directory lists as empty, not an error. */
    listFiles(relPath?: string, scope?: StorageScope): Promise<WorkspaceFileEntry[]>;
    exists(relPath: string, scope?: StorageScope): Promise<boolean>;
    /** Delete a single file. Deleting something already gone is not an error. */
    deleteFile(relPath: string, scope?: StorageScope): Promise<void>;
    /**
     * The two project-root-relative roots you own, or `null` when NO PROJECT IS
     * OPEN — i.e. when your storage has nowhere to live yet.
     *
     * That null is the supported way to tell "no project" apart from "something
     * is wrong with my data": other calls on this namespace reject when no
     * project is open. Check this first, and pair it with
     * `workspace.onDidChangeProject` to recover when one is opened.
     */
    roots(): Promise<{ private: string; public: string } | null>;
  }

  /** Read-only view of the document being diagnosed. */
  interface TextDocument {
    readonly languageId: string;
    readonly filePath: string;
    getText(): string;
  }

  /** An offset-based finding returned by a diagnostic provider. */
  interface Diagnostic {
    /** Kind id (e.g. "spelling", "style", or a custom id you define). */
    kind: string;
    /** Character offset into the document text. */
    offset: number;
    /** Length in characters of the flagged span. */
    length: number;
    /** Message shown to the user (the host prefixes your extension name). */
    message: string;
    /** Use `multilo.DiagnosticSeverity.*`. Defaults to Warning. */
    severity?: number;
    /** Stable rule id for this finding. */
    ruleId?: string;
    /** Short remediation hint. */
    suggestion?: string;
    /** If set, the user can one-click replace the flagged span with this. */
    replacement?: string;
  }

  interface DiagnosticSelector {
    /** Language ids this provider applies to (omit/empty = any). */
    languages?: string[];
    /** Glob-ish patterns, e.g. ["*.md", "*.txt"] (omit/empty = any). */
    filePatterns?: string[];
  }

  interface DiagnosticProvider {
    provideDiagnostics(
      document: TextDocument,
    ): Diagnostic[] | Promise<Diagnostic[]>;
  }

  /** A cursor location. `offset` is the character offset into the document. */
  interface Position {
    offset: number;
    line: number;
    column: number;
  }

  /** An offset-based span [start, end). */
  interface OffsetRange {
    start: number;
    end: number;
  }

  interface CompletionItem {
    /** Text shown in the list. */
    label: string;
    /** Text inserted on accept (defaults to `label`). */
    insertText?: string;
    detail?: string;
    documentation?: string;
    /** e.g. "keyword" | "snippet" | "value" | "reference" | "text" (maps to an icon). */
    kind?: string;
  }

  interface CompletionProvider {
    provideCompletionItems(
      document: TextDocument,
      position: Position,
    ): CompletionItem[] | Promise<CompletionItem[]>;
  }

  interface Hover {
    /** Markdown string(s) shown in the hover. */
    contents: string | string[];
  }

  interface HoverProvider {
    provideHover(
      document: TextDocument,
      position: Position,
    ): Hover | null | Promise<Hover | null>;
  }

  /** One text replacement: replace `length` chars at `offset` with `newText`. */
  interface TextEditChange {
    offset: number;
    length: number;
    newText: string;
  }

  interface CodeAction {
    title: string;
    /** e.g. "quickfix" | "refactor". */
    kind?: string;
    /** Edits applied when the action is accepted. */
    edit?: { changes: TextEditChange[] };
    /** Or run a command instead of / in addition to editing. */
    command?: { id: string; args?: unknown[] };
  }

  interface CodeActionContext {
    /** Diagnostics overlapping the range (when invoked from a problem). */
    diagnostics?: Diagnostic[];
  }

  interface CodeActionProvider {
    provideCodeActions(
      document: TextDocument,
      range: OffsetRange,
      context: CodeActionContext,
    ): CodeAction[] | Promise<CodeAction[]>;
  }

  interface MultiloLanguages {
    /** Register a provider that lints documents matching `selector`. Needs `diagnostics.provide`. */
    registerDiagnosticProvider(
      selector: DiagnosticSelector | null,
      provider: DiagnosticProvider,
    ): Disposable;
    /** Register an autocomplete provider. Needs `languages.provide`. */
    registerCompletionProvider(
      selector: DiagnosticSelector | null,
      provider: CompletionProvider,
    ): Disposable;
    /** Register a hover provider. Needs `languages.provide`. */
    registerHoverProvider(
      selector: DiagnosticSelector | null,
      provider: HoverProvider,
    ): Disposable;
    /** Register a code-action (quick-fix / rewrite) provider. Needs `languages.provide`. */
    registerCodeActionProvider(
      selector: DiagnosticSelector | null,
      provider: CodeActionProvider,
    ): Disposable;
  }

  interface MultiloCommands {
    /** Register a command. Declare it under `contributes.commands` too, and
     *  `commands.register` in `permissions`. */
    registerCommand(id: string, handler: (...args: any[]) => any): Disposable;
    /** Invoke a command by id (yours or another extension's). In the
     *  `web_worker` sandbox only your own commands can be invoked. */
    executeCommand<T = unknown>(id: string, ...args: any[]): T;
  }

  interface AiMessage {
    role: "system" | "user" | "assistant";
    content: string;
  }

  interface AiChatRequest {
    /** The conversation so far. A leading `system` message is also honored. */
    messages: AiMessage[];
    /** Optional system prompt, prepended as a system message. */
    system?: string;
    /** Override the active model id (defaults to the user's selected model). */
    model?: string;
    temperature?: number;
    maxTokens?: number;
    /** Abort the stream early. */
    signal?: AbortSignal;
  }

  interface AiCompleteOptions {
    system?: string;
    model?: string;
    temperature?: number;
    maxTokens?: number;
    signal?: AbortSignal;
  }

  /**
   * Talk to Multilo's own model. The host mediates every call — your extension
   * never holds a key or endpoint, and usage is billed to the user's account
   * under their existing consent + credits. Needs `ai.invoke`, a verified
   * publisher and the user's consent (asked on first use); a community
   * publisher is refused.
   */
  interface MultiloAi {
    /** Stream a chat completion as an async iterable of token deltas. */
    chat(request: AiChatRequest): AsyncIterable<string>;
    /** One-shot completion; resolves to the full text. */
    complete(prompt: string, options?: AiCompleteOptions): Promise<string>;
  }

  // ---------- speech (text-to-speech + speech-to-text) ----------

  /** High-level speech engine state. */
  type SpeechState = "idle" | "speaking" | "listening";

  /** A text-to-speech voice offered by the active provider. */
  interface SpeechVoice {
    /** Stable id used to select this voice (e.g. the platform voiceURI). */
    id: string;
    /** Human-readable name, e.g. "Microsoft Aria (Natural)". */
    name: string;
    /** BCP-47 language tag, e.g. "en-US". */
    lang: string;
    /** True if this is the platform's default voice. */
    default?: boolean;
    /** True if synthesis runs on-device (no network). */
    localService?: boolean;
  }

  interface SpeechSpeakOptions {
    /** Voice id (see getVoices). Defaults to the user's configured voice. */
    voice?: string;
    /** BCP-47 language; helps pick a voice when `voice` is unset. */
    lang?: string;
    /** Speaking rate, 0.1–10 (default 1). */
    rate?: number;
    /** Pitch, 0–2 (default 1). */
    pitch?: number;
    /** Volume, 0–1 (default 1). */
    volume?: number;
    /** Interrupt any current speech before speaking (default true). */
    interrupt?: boolean;
    /** Abort this utterance early. */
    signal?: AbortSignal;
  }

  interface DictationOptions {
    /** BCP-47 language to recognize, e.g. "en-US". */
    lang?: string;
    /** Emit interim (partial) results as the user speaks (default true). */
    interimResults?: boolean;
    /** Keep listening across pauses until stop() (default true). */
    continuous?: boolean;
    /** Preferred engine: "auto" (default) | "local" (on-device) | "web". */
    engine?: "auto" | "local" | "web";
  }

  interface DictationResult {
    /** Recognized text for this segment. */
    transcript: string;
    /** True once this segment is final (won't change). */
    isFinal: boolean;
    /** 0–1 recognizer confidence, when available. */
    confidence?: number;
  }

  interface DictationError {
    /** Stable code, e.g. "no-speech" | "not-allowed" | "network" | "unavailable". */
    code: string;
    message: string;
  }

  /** A live dictation (speech-to-text) session. */
  interface DictationSession {
    /** Interim + final results as recognition proceeds. */
    onResult(cb: (result: DictationResult) => void): Disposable;
    /** Recognizer error (e.g. no-speech, network, not-allowed). */
    onError(cb: (error: DictationError) => void): Disposable;
    /** The session ended (stopped or recognizer closed). */
    onEnd(cb: () => void): Disposable;
    /** Stop listening and finalize the last result. */
    stop(): void;
    /** Stop immediately without finalizing. */
    abort(): void;
  }

  /**
   * An engine implementation a trusted, in-process extension can register to back the
   * speech API. The host uses the
   * most-recently-registered provider and falls back to the built-in default.
   * Every method is optional — supply only what your engine does.
   */
  interface SpeechProvider {
    /** Provider id (diagnostics / selection). */
    id?: string;
    speak?(text: string, options: SpeechSpeakOptions): Promise<void>;
    stopSpeaking?(): void;
    pauseSpeaking?(): void;
    resumeSpeaking?(): void;
    getVoices?(): SpeechVoice[] | Promise<SpeechVoice[]>;
    startDictation?(options: DictationOptions): DictationSession | Promise<DictationSession>;
    /** Whether dictation is usable right now (mic + engine ready). */
    canDictate?(): boolean | Promise<boolean>;
  }

  /**
   * Text-to-speech and speech-to-text, host-mediated. Consuming the API needs
   * the `speech.use` permission; the host owns the microphone, voices and the
   * active engine. Registering a provider needs `speech.provide` and is
   * first-party and in-process only (a DOM-bound engine can't run in the worker
   * sandbox).
   */
  interface MultiloSpeech {
    /** Speak `text`. Resolves when speech finishes; rejects/resolves on abort. */
    speak(text: string, options?: SpeechSpeakOptions): Promise<void>;
    /** Stop all speech immediately. */
    stopSpeaking(): void;
    /** Pause the current utterance (resume with resumeSpeaking). */
    pauseSpeaking(): void;
    resumeSpeaking(): void;
    /** Whether speech is currently being spoken. */
    isSpeaking(): boolean;
    /** Available TTS voices. */
    getVoices(): Promise<SpeechVoice[]>;
    /** Begin a dictation session (acquires the mic / loads the engine). Uses the
     *  microphone, so beyond `speech.use` it needs a verified publisher and the
     *  user's consent; otherwise it is refused. */
    startDictation(options?: DictationOptions): Promise<DictationSession>;
    /** Whether any speech engine is present. */
    isAvailable(): boolean;
    /** Whether dictation (speech-to-text) is usable right now. */
    canDictate(): boolean;
    /** Current engine state. */
    getState(): SpeechState;
    /** Subscribe to engine state changes. */
    onStateChange(cb: (state: SpeechState) => void): Disposable;
    /** Whether the speech UX (mic / read-aloud) is opted-in. */
    isEnabled(): boolean;
    /** Opt the user in/out of the speech UX. `speech.use` + verified publisher
     *  + user consent; ignored otherwise. */
    setEnabled(on: boolean): void;
    /** Register an engine implementation (needs `speech.provide`; first-party,
     *  in-process only — a no-op in the sandbox). */
    registerProvider(provider: SpeechProvider): Disposable;
  }

  // ---------- runtime (native execution; first-party only) ----------

  /** A streamed progress event from a long-running runtime op. */
  interface RuntimeProgressEvent {
    /** Which stage emitted this: "npm" | "install" | "run". */
    phase?: string;
    /** A human-readable status line, when present. */
    message?: string;
    /** Raw stdout/stderr chunk (install / run), when present. */
    chunk?: string;
    /** "stdout" | "stderr" for a run chunk. */
    stream?: string;
    /** Download progress (bytes) for a provisioning step. */
    received?: number;
    total?: number;
  }

  interface RuntimeInstallOptions {
    /** Package specs to install (npm). Empty installs from an existing
     *  package.json the extension wrote into its storage. */
    packages?: string[];
    /** Working directory, relative to the extension's storage root. */
    cwd?: string;
    timeoutMs?: number;
  }

  interface RuntimeRunOptions {
    /** Node script to run, relative to the extension's storage root. The host
     *  runs `node <script>` on the app's bundled Node.js runtime — never an arbitrary
     *  binary. */
    script: string;
    /** Arguments passed to the script. */
    args?: string[];
    /** Working directory, relative to the extension's storage root. */
    cwd?: string;
    /** Extra environment variables (string values only). */
    env?: Record<string, string>;
    timeoutMs?: number;
  }

  interface RuntimeResult {
    ok: boolean;
    exitCode?: number;
    stdout?: string;
    stderr?: string;
    error?: string;
  }

  /**
   * Native execution for Multilo's first-party extensions. The extension provisions
   * a package manager, installs dependencies, and runs Node scripts that are
   * CONFINED to its own private storage directory: nothing touches the user's
   * project or system, and `run` only ever executes `node <script>` on the
   * app's bundled Node.js runtime, never an arbitrary binary the extension names.
   * Needs the `runtime.execute` permission and is first-party only: a marketplace
   * extension is refused even if it is verified and declares the permission.
   * Heavy first-use downloads (a package manager, dependencies) land in the
   * extension's storage — nothing ships in the installer.
   */
  interface MultiloRuntime {
    /** Absolute path of this extension's private storage directory. */
    getStoragePath(): Promise<string>;
    /** Write a file (path relative to storage; parent dirs auto-created). */
    writeFile(relPath: string, content: string): Promise<{ ok: boolean; path?: string }>;
    /** Read a file from storage (utf8 by default). */
    readFile(relPath: string, encoding?: "utf8"): Promise<string>;
    /** Create a directory in storage (recursive). */
    mkdir(relPath: string): Promise<{ ok: boolean }>;
    /** Shallow directory listing within storage. */
    list(relPath?: string): Promise<{ ok: boolean; items?: Array<{ name: string; isDirectory: boolean; isFile: boolean }> }>;
    /** Whether a path exists within storage. */
    exists(relPath: string): Promise<{ ok: boolean; exists?: boolean }>;
    /** Probe for a system Node + npm (informational; provisioning is automatic). */
    detect(): Promise<{ node: string | null; npm: string | null }>;
    /** Ensure a package manager is provisioned (downloads on first use). */
    ensureRuntime(spec?: { runtime?: string }, onProgress?: (e: RuntimeProgressEvent) => void): Promise<{ ok: boolean; error?: string }>;
    /** Install npm dependencies into the extension's storage. */
    installDeps(options: RuntimeInstallOptions, onProgress?: (e: RuntimeProgressEvent) => void): Promise<RuntimeResult>;
    /** Run a Node script that lives in the extension's storage. */
    run(options: RuntimeRunOptions, onProgress?: (e: RuntimeProgressEvent) => void): Promise<RuntimeResult>;
  }

  interface WorkspaceConfiguration {
    /** Read a setting; falls back to the contributed default, then `fallback`. */
    get<T = unknown>(key: string, fallback?: T): T;
    /** Persist a setting (re-runs diagnostics so it takes effect immediately). */
    update(key: string, value: unknown): void;
    /** All settings for this extension (contributed defaults + overrides). */
    all(): Record<string, unknown>;
  }

  interface WorkspaceFileEntry {
    name: string;
    isDirectory: boolean;
    isFile: boolean;
  }

  interface ProjectInfo {
    /** The open project folder's display name. */
    name: string;
    /** Absolute path of the project root. Present for in-process built-ins;
     *  OMITTED in the Web Worker sandbox (the absolute path stays host-side —
     *  sandboxed extensions use project-root-relative paths via the fs methods). */
    rootPath?: string;
  }

  interface ActiveFileInfo {
    path: string;
    languageId: string;
  }

  interface MultiloWorkspace {
    /** Text of the currently-focused editor, if any. Needs `workspace.readText`.
     *  In the `web_worker` sandbox it is the text of the last document your
     *  diagnostic provider was given: "" until it has run, and always "" without
     *  `diagnostics.provide` and `workspace.readText`. */
    getActiveText(): string;
    /** This extension's configuration (see `contributes.configuration`). */
    getConfiguration(): WorkspaceConfiguration;

    // --- Scoped filesystem. All paths are PROJECT-ROOT-RELATIVE (no absolute
    // paths, no `..`). Reads may touch anything in the project; writes are
    // confined to the `.multilo/` and `Multilo/` subtrees. Reads need
    // `workspace.readFiles`, writes need `workspace.writeFiles`; both need a
    // verified publisher + user consent. ---
    /** Read a UTF-8 file. Rejects if missing / outside the project. */
    readFile(relPath: string): Promise<string>;
    /** Create or overwrite a UTF-8 file (parent dirs auto-created). */
    writeFile(relPath: string, content: string): Promise<void>;
    /** Append to a UTF-8 file (created if absent). */
    appendFile(relPath: string, content: string): Promise<void>;
    /** Shallow directory listing (defaults to the project root). */
    listFiles(relPath?: string): Promise<WorkspaceFileEntry[]>;
    /** Whether a file/dir exists at `relPath`. */
    exists(relPath: string): Promise<boolean>;
    /** Create a directory (recursive). */
    createDirectory(relPath: string): Promise<void>;
    /** Delete a single file. */
    deleteFile(relPath: string): Promise<void>;

    // --- Read-only project context. Needs `workspace.context` (verified
    // publisher + user consent). Returns null/[] (never throws) when no project
    // is open or the permission is absent. ---
    /** The open project ({ name, rootPath }), or null. */
    getProject(): ProjectInfo | null;
    /**
     * The active editor file, or null when none is open.
     *
     * Needs EITHER permission, and which one you hold changes what you get:
     *  - `workspace.activeFile` — available to ANY extension, no trust tier.
     *    `path` is PROJECT-RELATIVE (`chapters/03-results.md`). This is the
     *    document's name, not its contents; to read the text you still need the
     *    trusted `workspace.readFiles`.
     *  - `workspace.context` — verified publisher + user consent; `path` is absolute.
     */
    getActiveFile(): ActiveFileInfo | null;
    /** Open file paths (a recent-activity view). */
    recentFiles(): string[];
    /** Subscribe to active-file changes. */
    onDidChangeActiveFile(cb: (file: { path: string }) => void): Disposable;
    /**
     * The open project changed — the user switched, or an extension called
     * `openProject`. No permission and no trust tier: the callback carries no
     * data, only the fact of the change.
     *
     * ANY extension that caches something it read from `multilo.storage.*` MUST
     * subscribe. Storage resolves the project root when the call is made, not
     * when the data was read, so state loaded from one project is written into
     * the next one unless it is dropped here. `context.workspaceState` handles
     * this for you; an extension's own in-memory copy does not.
     *
     * In-process only (like `multilo.storage`).
     */
    onDidChangeProject(cb: () => void): Disposable;

    // --- Project management. Needs `workspace.manageProjects` (first-party
    // only). Lets an extension list the user's projects and switch which one is
    // active (so the scoped fs + context above retarget to it). ---
    /** The user's projects. `[]` when denied. */
    listProjects(): Promise<Array<{ id: string; name: string; isOpen: boolean }>>;
    /** Open (and switch to) a project by id; resolves { ok, name }. Rejects when denied. */
    openProject(projectId: string): Promise<{ ok: boolean; name?: string }>;

    // --- library + documents (read-only; verified publisher + user consent). ---
    /** The project's library sources ([{ path, label, scope }]). Needs
     *  `workspace.context`; [] when denied. */
    getLibrarySources(): Promise<Array<{ path: string; label: string; scope: string }>>;
    /** Extract a document's plain text (PDF / Word / PowerPoint / text) by path.
     *  Needs `workspace.readFiles`. */
    readDocumentText(filePath: string, opts?: { maxChars?: number }): Promise<string>;
  }

  interface MultiloWindow {
    /** Open a file in the app's viewer/editor (a viewer contributed through
     *  `contributes.customEditors` can handle it). Verified publisher + user
     *  consent; resolves to whether it opened. */
    openFile(filePath: string): Promise<boolean>;
    /** Show a transient message to the user. */
    showMessage(kind: "info" | "warn" | "error", text: string): void;
    /** Register a custom editor for a viewType (declared in
     *  contributes.customEditors). In-process only. */
    registerCustomEditorProvider(viewType: string, provider: CustomEditorProvider): Disposable;
    /** Create a hardened (sandboxed, CSP-locked, local-only) webview panel.
     *  In-process only. */
    createWebviewPanel(viewType: string, title: string, options?: Record<string, unknown>): WebviewPanel;
    /**
     * Create a tree view for a `contributes.views` entry. You supply DATA and
     * the host renders it — no HTML, no script crosses the boundary.
     *
     * In-process only: not available in the `web_worker` sandbox.
     *
     * Returned synchronously; updates are buffered until the view is first shown.
     */
    createTreeView(viewId: string, options?: TreeViewOptions): TreeView;
    /** Sugar for `createTreeView(viewId, { treeDataProvider })` when you don't
     *  need the handle back. In-process only. */
    registerTreeDataProvider(viewId: string, provider: TreeDataProvider): Disposable;
    /** Create a status-bar item. Call `show()` to display it. No permission. */
    createStatusBarItem(options?: StatusBarItemOptions): StatusBarItem;
    /** Show a filterable picker; resolves to the chosen item, or undefined if dismissed. */
    showQuickPick<T extends QuickPickItem | string>(items: T[], options?: QuickPickOptions): Promise<T | undefined>;
    /** Show a single-line input; resolves to the text, or undefined if dismissed. */
    showInputBox(options?: InputBoxOptions): Promise<string | undefined>;
    /** Run `task` while showing progress; resolves to the task's result.
     *  In-process only. */
    withProgress<T>(options: ProgressOptions, task: (progress: Progress) => Thenable<T> | T): Promise<T>;
    /** Open a streaming chat panel, rendered by the host from STRUCTURED data
     *  (you never supply HTML or script). Verified publisher + user consent;
     *  others get an inert no-op handle. */
    createChatPanel(options?: ChatPanelOptions): ChatPanel;
  }

  // ---------- tree views (you supply data; the host draws it) ----------

  /** How a row opens. `expanded`/`collapsed` are the STARTING position only —
   *  once the user toggles a row, that is theirs, and a refresh will not undo it. */
  type TreeItemCollapsibleState = "none" | "collapsed" | "expanded";
  type TreeItemCheckboxState = "unchecked" | "checked";

  interface TreeItemBadge {
    text: string;
    tone?: "default" | "warn" | "danger";
  }

  interface TreeItem {
    /** Stable id. Generated from position if omitted — supply one if you care
     *  about expansion, selection or drag surviving a refresh. */
    id?: string;
    label: string;
    /** Dimmed text after the label (a due date, a count). */
    description?: string;
    tooltip?: string;
    /** Lucide icon name. Filtered to [a-zA-Z0-9-] by the host. */
    icon?: string;
    collapsibleState?: TreeItemCollapsibleState;
    /** Omit for no checkbox at all — which is different from an unchecked one. */
    checkboxState?: TreeItemCheckboxState;
    /** What `view/item/context` menu entries match on via `when: "viewItem == x"`. */
    contextValue?: string;
    /** Run when the row is clicked. */
    command?: { id: string; args?: unknown[] };
    /** Allow rename-in-place (double-click). Commits on Enter; Escape and blur
     *  both cancel. */
    editable?: boolean;
    badges?: Array<TreeItemBadge | string>;
    /** Children may be supplied inline instead of via getChildren. */
    children?: TreeItem[];
  }

  interface TreeDataProvider {
    /** Root children when `element` is undefined; that element's children
     *  otherwise. May be async. */
    getChildren(element?: TreeItem): TreeItem[] | Promise<TreeItem[]>;
  }

  interface TreeViewOptions {
    treeDataProvider?: TreeDataProvider;
    /** Show an "add an item" row pinned above the tree, so items are added in
     *  place rather than through an input box. */
    quickAdd?: { placeholder?: string };
  }

  interface TreeView {
    /** A line above the tree (an empty state, a filter summary). */
    message: string;
    /** The same line, optionally with ONE action beside it — "Deleted X · Undo".
     *  The action runs a contributed command of yours, so it needs no new
     *  permission and behaves like every other action in the view. */
    setMessage(text: string, action?: { label: string; command: string; args?: unknown[] }): void;
    /** A count on this view's bar row. */
    badge: { value: number; tooltip?: string } | null;
    /** Re-read the provider and repaint. */
    refresh(): Promise<void>;
    reveal(id: string): void;
    onDidChangeCheckboxState(cb: (e: { id: string; state: TreeItemCheckboxState }) => void): Disposable;
    onDidChangeSelection(cb: (e: { id: string }) => void): Disposable;
    /** Rename-in-place committed (see TreeItem.editable). */
    onDidEditLabel(cb: (e: { id: string; label: string }) => void): Disposable;
    /** The quick-add row was submitted. */
    onDidQuickAdd(cb: (e: { text: string }) => void): Disposable;
    /** The quick-add text CHANGED (every keystroke). Parse it and call
     *  `setQuickAddPreview` so the user sees what the line will become before
     *  committing it. */
    onDidQuickAddInput(cb: (e: { text: string }) => void): Disposable;
    /** Show what the typed line parses to. Chips are host-rendered from this
     *  data; pass null to clear. */
    setQuickAddPreview(preview: { title?: string; chips?: Array<{ label: string; tone?: 'default' | 'warn' | 'danger' } | string> } | null): void;
    /** A row was dragged onto another row. */
    onDidDrop(cb: (e: { sourceId: string; targetId: string }) => void): Disposable;
    onDidExpandElement(cb: (e: { id: string }) => void): Disposable;
    onDidCollapseElement(cb: (e: { id: string }) => void): Disposable;
    /** The Delete key was pressed on a row. The host does NOT delete anything —
     *  it reports the intent so you can confirm, offer an undo, or ignore it. */
    onDidDelete(cb: (e: { id: string; contextValue?: string }) => void): Disposable;
    dispose(): void;
  }

  interface ChatPanelOptions {
    title?: string;
    placeholder?: string;
  }
  interface ChatMessageInput {
    /** Stable id so you can stream into the message via appendToMessage; auto-generated if omitted. */
    id?: string;
    role: "user" | "assistant";
    text?: string;
  }
  interface ChatSuggestion {
    id: string;
    label: string;
  }
  /** A streaming conversation surface. Drive it with addMessage / appendToMessage
   *  (token streaming) / setStatus / setSuggestions; listen via onSubmit / onSuggestion. */
  interface ChatPanel {
    /** Append a message; returns its id (pass it to appendToMessage to stream). */
    addMessage(message: ChatMessageInput): string;
    /** Stream more text into an existing message. */
    appendToMessage(id: string, delta: string): void;
    /** A subtle status line (e.g. "thinking…"). */
    setStatus(text: string): void;
    /** Clickable suggestion chips above the input (e.g. the day's questions). */
    setSuggestions(suggestions: Array<ChatSuggestion | string>): void;
    clearSuggestions(): void;
    clearMessages(): void;
    /** Fired when the user sends a message. */
    onSubmit(cb: (text: string) => void): Disposable;
    /** Fired when the user clicks a suggestion chip (receives its id). */
    onSuggestion(cb: (id: string) => void): Disposable;
    reveal(): void;
    hide(): void;
    dispose(): void;
  }

  interface StatusBarItemOptions {
    text?: string;
    tooltip?: string;
    /** A command id (or { id, args }) run when the item is clicked. In the
     *  `web_worker` sandbox only a command id string is supported. */
    command?: string | { id: string; args?: unknown[] };
  }
  interface StatusBarItem {
    text: string;
    tooltip: string;
    command: string | { id: string; args?: unknown[] } | null;
    show(): void;
    hide(): void;
    dispose(): void;
  }

  interface QuickPickItem {
    label: string;
    description?: string;
    detail?: string;
  }
  interface QuickPickOptions {
    placeholder?: string;
  }
  interface InputBoxOptions {
    prompt?: string;
    placeholder?: string;
    value?: string;
    password?: boolean;
    okLabel?: string;
  }

  interface ProgressOptions {
    title?: string;
    /** Show a determinate bar driven by progress.report({ increment }). Default true. */
    determinate?: boolean;
  }
  interface Progress {
    report(value: { increment?: number; message?: string }): void;
  }
  type Thenable<T> = PromiseLike<T>;

  interface Webview {
    /** Local, bundled HTML only (rendered under a strict CSP — no remote, no eval). */
    html: string;
    postMessage(message: unknown): void;
    onDidReceiveMessage(cb: (message: unknown) => void): Disposable;
  }

  interface WebviewPanel {
    readonly webview: Webview;
    onDidDispose(cb: () => void): Disposable;
    dispose(): void;
  }

  interface CustomEditorProvider {
    /** Render `document` (e.g. a file) into the hardened `panel`. */
    resolveCustomEditor(document: { filePath: string }, panel: WebviewPanel): void | Promise<void>;
  }
}

/** An extension module: export these from your `entryPoint`. */
export interface ExtensionModule {
  activate(context: ExtensionContext): void | Promise<void>;
  deactivate?(): void | Promise<void>;
}
