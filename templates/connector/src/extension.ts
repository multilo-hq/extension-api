// Citation Connector — a starter that ties together the four "connector" APIs:
//   • multilo.secrets  — store a contact email (Crossref's "polite pool" mailto)
//   • multilo.net      — brokered HTTPS fetch to the ONE host the manifest declared
//   • multilo.editor   — read the selected DOI, insert the formatted citation
//   • multilo.events   — react when the document is saved
//
// Every sensitive call below is gated by the host: the publisher must be verified
// and the user consents (once per capability, on first use). In a web_worker extension
// these APIs are async, so we `await` them. Types come from @multilo/extension-api.

export function activate(context: ExtensionContext): void {
  // 1) secrets — let the user store a contact email (optional; Crossref asks for
  //    one to put you in their faster "polite" pool). Stored encrypted by the host.
  context.subscriptions.push(
    multilo.commands.registerCommand("connector.setMailto", async () => {
      const email = await multilo.window.showInputBox({
        prompt: "Contact email for Crossref (stored encrypted; optional)",
        placeholder: "you@example.com",
      });
      if (email) {
        await multilo.secrets.set("mailto", String(email));
        multilo.window.showMessage("info", "Saved. Crossref lookups will use the polite pool.");
      }
    }),
  );

  // 2) net + editor — look up the SELECTED DOI on Crossref and insert a citation.
  context.subscriptions.push(
    multilo.commands.registerCommand("connector.lookupDoi", async () => {
      const sel = await multilo.editor.getSelection();
      const doi = (sel?.text || "").trim();
      if (!doi) {
        multilo.window.showMessage("warn", "Select a DOI first (e.g. 10.1145/3292500.3330701).");
        return;
      }

      const mailto = await multilo.secrets.get("mailto");
      const qs = mailto ? `?mailto=${encodeURIComponent(mailto)}` : "";
      // The broker only permits api.crossref.org (declared in the manifest); any
      // other URL is refused, and redirects are not followed.
      const res = await multilo.net.fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}${qs}`);
      if (!res.ok) {
        multilo.window.showMessage("error", `Lookup failed (${res.error || res.status || "error"}).`);
        return;
      }

      try {
        const work = JSON.parse(res.body || "{}").message || {};
        const authors = (work.author || [])
          .map((a: any) => [a.family, a.given].filter(Boolean).join(", "))
          .join("; ");
        const title = (work.title && work.title[0]) || "(untitled)";
        const year = work.issued?.["date-parts"]?.[0]?.[0] || "n.d.";
        const venue = (work["container-title"] && work["container-title"][0]) || "";
        const citation = `${authors} (${year}). ${title}. ${venue}. https://doi.org/${doi}`;
        await multilo.editor.replaceSelection(citation);
      } catch {
        multilo.window.showMessage("error", "Could not parse the Crossref response.");
      }
    }),
  );

  // 3) events — a tiny reactive hook (here: just a heads-up on save).
  context.subscriptions.push(
    multilo.events.onDidSaveDocument(() => {
      multilo.window.showMessage("info", "Saved — run “Insert citation for selected DOI” on any DOI.");
    }),
  );
}

export function deactivate(): void {
  // Disposables pushed to context.subscriptions are cleaned up by the host.
}
