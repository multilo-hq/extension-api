// Hello-World Multilo extension.
// Demonstrates a contributed command + a diagnostic provider that flags TODOs.
// The `multilo` global and the ExtensionContext / Diagnostic / TextDocument
// types come from @multilo/extension-api (see ../tsconfig.json).

export function activate(context: ExtensionContext): void {
  // A command — also declared under `contributes.commands` in manifest.json so
  // it shows in the extension's detail page and can be invoked by id.
  context.subscriptions.push(
    multilo.commands.registerCommand("helloWorld.sayHello", () => {
      multilo.window.showMessage(
        "info",
        "Hello from your first Multilo extension!",
      );
    }),
  );

  // A diagnostic provider: flag the word "TODO" in prose documents and offer a
  // suggestion. Diagnostics are offset-based; the host renders them and (when
  // `replacement` is set) offers a one-click fix.
  context.subscriptions.push(
    multilo.languages.registerDiagnosticProvider(
      { languages: ["markdown", "plaintext"], filePatterns: ["*.md", "*.txt"] },
      {
        provideDiagnostics(document: TextDocument): Diagnostic[] {
          const out: Diagnostic[] = [];
          for (const match of document.getText().matchAll(/\bTODO\b/g)) {
            out.push({
              kind: "todo",
              offset: match.index ?? 0,
              length: match[0].length,
              message: "unresolved TODO.",
              severity: multilo.DiagnosticSeverity.Info,
              ruleId: "hello-todo",
              suggestion: "Resolve or remove this TODO before publishing.",
            });
          }
          return out;
        },
      },
    ),
  );
}

export function deactivate(): void {
  // Anything pushed to context.subscriptions is disposed by the host for you.
}
