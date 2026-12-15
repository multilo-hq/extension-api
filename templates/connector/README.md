# Citation Connector (starter)

A starter **connector** extension showing the four capabilities that let an extension
integrate an external service:

| API | Used for | Permission |
|-----|----------|------------|
| `multilo.net.fetch` | Look up a DOI on Crossref | `network.api.crossref.org` |
| `multilo.secrets` | Store a contact email (encrypted) | `secrets.use` |
| `multilo.editor` | Read the selected DOI, insert the citation | `editor.write` |
| `multilo.events` | React on document save | `events.subscribe` |

## Try it
1. `npm i -g @multilo/cli`
2. From this folder: `multilo validate`, then `multilo publish` to submit it for review.
3. Once it's installed, select a DOI (e.g. `10.1145/3292500.3330701`) and run
   **“Connector: Insert citation for selected DOI.”**

## The security model (important)
These are **sensitive capabilities**, so they are **deny-by-default**:

- They work only for a **verified publisher** (prove you own your domain at
  `www.multilo.com/marketplace/manage`) **and** after the **user grants them** — the
  first time your extension calls each one, the user sees a one-time Allow/Deny prompt.
- **Network is allow-listed.** You declare exact hosts as `network.<host>`
  permissions (here, `network.api.crossref.org`). The host re-validates every
  request, blocks private/loopback addresses, refuses redirects, and caps size +
  time. There is **no** raw-socket or arbitrary-URL access.
- **Secrets** are encrypted with the OS keychain and namespaced to your
  extension — no other extension can read them.
- A **community** (unverified) extension cannot use any of these, regardless of what
  it declares. `process.spawn` is first-party only.

Declare only the hosts and capabilities you actually need — the consent prompt
and the marketplace review both scrutinise them.
