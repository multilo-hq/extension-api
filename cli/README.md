# @multilo/cli

Publish Multilo extensions to the Multilo marketplace from the command line. It validates your manifest, packages the extension into a
zip, and submits it for automated scanning + human review. Package bytes upload
straight to storage via a presigned URL; nothing heavy passes through the API.

## Install

```sh
npm install -g @multilo/cli
```

## Authenticate

Generate a token at
[multilo.com/marketplace/manage](https://www.multilo.com/marketplace/manage)
("Publish from the command line" → **Generate a CLI token**), then:

```sh
multilo login --token <token>
```

Credentials are stored in `~/.multilo/cli.json`. `--registry <url>` points the
CLI at another marketplace server (the default is `https://www.multilo.com`); it
is saved with the token.

## Commands

| Command | What it does |
|---|---|
| `multilo login --token <token> [--registry <url>]` | Save credentials |
| `multilo register --slug <slug> --name "<name>" [--website <url>] [--support <email>]` | Register a publisher, optionally with its website and support email (or do it at [multilo.com/marketplace/manage](https://www.multilo.com/marketplace/manage)) |
| `multilo whoami` | Show your account + the publishers you control |
| `multilo validate [dir]` | Check `manifest.json` (no network, no deps) |
| `multilo package [dir] [--out file.zip]` | Build a `.zip` locally |
| `multilo publish [dir]` | Validate → package → submit for review |
| `multilo unpublish <extensionId>` | Remove your extension from the marketplace |
| `multilo republish <extensionId>` | List an unpublished extension again |
| `multilo logout` | Forget credentials |

`dir` defaults to the current folder and must contain a `manifest.json`.

## Requirements

- `manifestVersion: 1`
- `extensionId` is `"<publisher-slug>.<name>"` — the publisher slug must be one
  you've registered (the CLI resolves which publisher to submit under from it).
- `runtime: "web_worker"` — every third-party extension runs in Multilo's sandbox.
- `package.entryPoint` points at your built entry file inside the folder, so
  build before you validate or publish (in a template: `npm run build`).

## Publish flow

```sh
multilo validate
multilo publish
```

`publish` prints the automated scan result. If the scanner flags **errors**
(e.g. an embedded secret, a missing entry point), the submission is set to
*changes requested* — fix and re-run `multilo publish`. Warnings pass through to
the human reviewer. Multilo signs approved packages with the marketplace key;
you never handle signing keys.

## Paid extensions (you keep control)

Multilo hosts and reviews the marketplace but does **not** process payments for
third-party extensions and is not the seller. If your extension is paid, you
handle licensing, billing, and tax yourself, and link your own pages in the
manifest:

```json
{
  "pricing": "paid",
  "purchaseUrl": "https://your-site.example/buy",
  "licenseUrl": "https://your-site.example/license"
}
```

Both are shown on the listing. By publishing you agree to the
[Marketplace Creator Agreement](https://www.multilo.com/marketplace/agreement).
