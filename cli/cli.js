#!/usr/bin/env node
'use strict';

// @multilo/cli — publish Multilo extensions from the terminal.
//
// It validates a manifest,
// packages the extension into a zip, and submits it to the creator API for
// automated scanning + human review. The package uploads straight to storage
// through a presigned URL; nothing heavy passes through the API.
//
// Auth: a Multilo bearer token (from your account) in `Authorization: Bearer`.
// Config lives in ~/.multilo/cli.json. Single-file, dependency-light (jszip is
// lazy-required only for packaging, so `validate` / `--help` need nothing).

const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const DEFAULT_REGISTRY = 'https://www.multilo.com';
const CONFIG_DIR = path.join(os.homedir(), '.multilo');
const CONFIG_PATH = path.join(CONFIG_DIR, 'cli.json');
const EXT_ID_RE = /^[a-z0-9][a-z0-9._-]*$/;
const IGNORE = new Set(['node_modules', '.git', '.multilo', '.DS_Store']);
const COMMUNITY_RUNTIME = 'web_worker';

function die(msg) { console.error('✗ ' + msg); process.exit(1); }
function ok(msg) { console.log('✓ ' + msg); }

function readConfig() {
  try { return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8')); } catch { return {}; }
}
function writeConfig(cfg) {
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2));
}
function registry(cfg) { return (cfg.registry || DEFAULT_REGISTRY).replace(/\/+$/, ''); }

// Minimal flag parser: collects --key value / --flag and positionals.
function parseArgs(argv) {
  const flags = {}; const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) { flags[key] = next; i++; }
      else flags[key] = true;
    } else pos.push(a);
  }
  return { flags, pos };
}

async function api(cfg, method, pathname, opts = {}) {
  if (!cfg.token) die('Not logged in. Run: multilo login --token <token>');
  const res = await fetch(registry(cfg) + pathname, {
    method,
    headers: {
      Authorization: 'Bearer ' + cfg.token,
      ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const text = await res.text();
  let json; try { json = text ? JSON.parse(text) : {}; } catch { json = { raw: text }; }
  if (!res.ok) die((json && json.message) || `${method} ${pathname} failed (${res.status}).`);
  return json;
}

function loadManifest(dir) {
  const p = path.join(dir, 'manifest.json');
  if (!fs.existsSync(p)) die(`No manifest.json found in ${path.resolve(dir)}.`);
  let manifest;
  try { manifest = JSON.parse(fs.readFileSync(p, 'utf8')); }
  catch (e) { die('manifest.json is not valid JSON: ' + e.message); }
  return manifest;
}

function validateManifest(m, dir) {
  const errors = [];
  if (m.manifestVersion !== 1) errors.push('manifestVersion must be 1.');
  if (!EXT_ID_RE.test(String(m.extensionId || ''))) errors.push('extensionId is missing or malformed (publisher.name).');
  if (!String(m.extensionId || '').includes('.')) errors.push('extensionId must be "<publisher-slug>.<name>".');
  if (!String(m.version || '').trim()) errors.push('version is required.');
  if (m.runtime !== COMMUNITY_RUNTIME) errors.push(`runtime must be "${COMMUNITY_RUNTIME}" for community extensions.`);
  if (!m.package || !String(m.package.entryPoint || '').trim()) errors.push('package.entryPoint is required.');
  else if (!fs.existsSync(path.join(dir, m.package.entryPoint))) errors.push(`package.entryPoint "${m.package.entryPoint}" not found on disk.`);
  return errors;
}

function walk(dir, base, out) {
  for (const name of fs.readdirSync(dir)) {
    if (IGNORE.has(name) || name.endsWith('.zip')) continue;
    const full = path.join(dir, name);
    const rel = base ? `${base}/${name}` : name;
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full, rel, out);
    else out.push({ full, rel });
  }
}

async function packageDir(dir) {
  const JSZip = require('jszip'); // lazy: validate/--help need no deps
  const zip = new JSZip();
  const files = [];
  walk(dir, '', files);
  if (!files.length) die('Nothing to package (empty directory).');
  for (const f of files) zip.file(f.rel, fs.readFileSync(f.full));
  const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  return { buffer, sha256, fileCount: files.length };
}

async function cmdLogin(flags) {
  const cfg = readConfig();
  if (flags.token) cfg.token = String(flags.token);
  if (flags.registry) cfg.registry = String(flags.registry);
  if (!cfg.token) die('Provide a token: multilo login --token <token> [--registry <url>]');
  writeConfig(cfg);
  ok(`Saved credentials for ${registry(cfg)}.`);
}

function cmdLogout() {
  try { fs.unlinkSync(CONFIG_PATH); } catch { /* already gone */ }
  ok('Logged out.');
}

async function cmdRegister(cfg, flags) {
  const slug = String(flags.slug || '').trim().toLowerCase();
  const name = String(flags.name || flags.displayName || '').trim();
  if (!slug || !name) {
    die('Usage: multilo register --slug <slug> --name "Display Name" [--website <url>] [--support <email>]');
  }
  const result = await api(cfg, 'POST', '/api/multilo/creator', {
    body: {
      action: 'register',
      slug,
      displayName: name,
      websiteUrl: flags.website ? String(flags.website) : undefined,
      supportEmail: flags.support ? String(flags.support) : undefined,
    },
  });
  ok(`Registered publisher "${result.publisher?.slug || slug}". Your extension ids must start with "${slug}.".`);
}

async function cmdWhoami(cfg) {
  const me = await api(cfg, 'GET', '/api/multilo/creator');
  ok(`Signed in as ${me.email}.`);
  const pubs = me.publishers || [];
  console.log(pubs.length ? 'Publishers:' : 'No publishers yet — register one on the website.');
  for (const p of pubs) console.log(`  - ${p.slug} (${p.displayName})${p.verified ? ' ✓' : ''} [${p.status}]`);
  const exts = me.extensions || [];
  if (exts.length) {
    console.log('Extensions:');
    for (const x of exts) console.log(`  - ${x.extensionId} v${x.version} [${x.isActive ? 'live' : 'unpublished'}]`);
  }
}

async function cmdUnpublish(cfg, extensionIdArg, republish) {
  const extensionId = String(extensionIdArg || '').trim().toLowerCase();
  if (!EXT_ID_RE.test(extensionId)) {
    die(`Usage: multilo ${republish ? 'republish' : 'unpublish'} <extensionId>`);
  }
  await api(cfg, 'POST', '/api/multilo/creator', {
    body: { action: republish ? 'republish' : 'unpublish', extensionId },
  });
  ok(republish
    ? `Republished ${extensionId} to the marketplace.`
    : `Unpublished ${extensionId} — no one new can install it; existing installs are untouched.`);
}

function cmdValidate(dir) {
  const manifest = loadManifest(dir);
  const errors = validateManifest(manifest, dir);
  if (errors.length) { for (const e of errors) console.error('  ✗ ' + e); die(`${errors.length} problem(s).`); }
  ok(`${manifest.extensionId} v${manifest.version} — manifest looks valid.`);
}

async function cmdPackage(dir, flags) {
  const manifest = loadManifest(dir);
  const errors = validateManifest(manifest, dir);
  if (errors.length) { for (const e of errors) console.error('  ✗ ' + e); die(`${errors.length} problem(s).`); }
  const { buffer, sha256, fileCount } = await packageDir(dir);
  const out = String(flags.out || flags.o || `${manifest.extensionId}-${manifest.version}.zip`);
  fs.writeFileSync(out, buffer);
  ok(`Packaged ${fileCount} files → ${out} (${(buffer.length / 1024).toFixed(1)} KB, sha256 ${sha256.slice(0, 12)}…).`);
}

async function cmdPublish(dir) {
  const cfg = readConfig();
  const manifest = loadManifest(dir);
  const errors = validateManifest(manifest, dir);
  if (errors.length) { for (const e of errors) console.error('  ✗ ' + e); die(`${errors.length} problem(s) — fix before publishing.`); }

  // Resolve which publisher to submit under from the extensionId namespace.
  const slug = String(manifest.extensionId).split('.')[0];
  const me = await api(cfg, 'GET', '/api/multilo/creator');
  const publisher = (me.publishers || []).find((p) => p.slug === slug);
  if (!publisher) die(`You don't control publisher "${slug}". Register it on the website first.`);
  if (publisher.status === 'suspended') die(`Publisher "${slug}" is suspended.`);

  const { buffer, sha256, fileCount } = await packageDir(dir);
  const fileName = `${manifest.extensionId}-${manifest.version}.zip`;
  console.log(`Packaged ${fileCount} files (${(buffer.length / 1024).toFixed(1)} KB).`);

  // 1) A presigned upload URL for the package.
  const up = await api(cfg, 'POST', '/api/multilo/creator', {
    // `size`: the upload URL signs the exact byte count (packages may be up to
    // 16 MB), so it must be known before the URL is made.
    body: { action: 'createUploadUrl', extensionId: manifest.extensionId, version: manifest.version, fileName, size: buffer.length },
  });
  let packageR2Key; let packageStorageId;
  if (up.r2Key) {
    const put = await fetch(up.uploadUrl, { method: up.method || 'PUT', headers: { 'Content-Type': 'application/zip' }, body: buffer });
    if (!put.ok) die(`Upload to storage failed (${put.status}).`);
    packageR2Key = up.r2Key;
  } else {
    const postRes = await fetch(up.uploadUrl, { method: 'POST', headers: { 'Content-Type': 'application/zip' }, body: buffer });
    const postJson = await postRes.json().catch(() => ({}));
    if (!postRes.ok || !postJson.storageId) die('Upload to storage failed.');
    packageStorageId = postJson.storageId;
  }
  ok('Uploaded package.');

  // 2) Submit for review.
  const result = await api(cfg, 'POST', '/api/multilo/creator', {
    body: {
      action: 'submit',
      publisherId: publisher.id,
      manifest,
      packageR2Key,
      packageStorageId,
      packageSha256: sha256,
      packageSize: buffer.length,
    },
  });
  ok(`Submitted ${result.extensionId} v${result.version} for review.`);
  printScan(result.scan);
}

function printScan(scan) {
  if (!scan) { console.log('  (automated scan pending — a reviewer will see it)'); return; }
  const findings = scan.findings || [];
  const errors = findings.filter((f) => f.level === 'error');
  const warnings = findings.filter((f) => f.level === 'warning');
  if (scan.ok && !warnings.length) { ok('Automated scan: no issues.'); return; }
  console.log(`Automated scan: ${errors.length} error(s), ${warnings.length} warning(s)`);
  for (const f of errors) console.error(`  ✗ ${f.code}: ${f.message}${f.file ? ' (' + f.file + ')' : ''}`);
  for (const f of warnings) console.log(`  ! ${f.code}: ${f.message}${f.file ? ' (' + f.file + ')' : ''}`);
  if (!scan.ok) console.log('Status: changes requested — fix the errors and re-publish.');
}

function help() {
  console.log(`multilo — publish Multilo extensions

Usage:
  multilo login --token <token> [--registry <url>]   Save credentials
  multilo logout                                      Forget credentials
  multilo register --slug <slug> --name "<name>" [--website <url>] [--support <email>]
                                                      Register a publisher
  multilo whoami                                      Show account + publishers
  multilo validate [dir]                              Check manifest.json
  multilo package  [dir] [--out file.zip]             Build a .zip locally
  multilo publish  [dir]                              Validate, package, submit for review
  multilo unpublish <extensionId>                     Remove your extension from the marketplace
  multilo republish <extensionId>                     Re-list a previously unpublished extension

The extension directory defaults to the current folder and must contain a
manifest.json (extensionId "<publisher-slug>.<name>", runtime "web_worker").`);
}

async function main() {
  const argv = process.argv.slice(2);
  const cmd = argv[0];
  const { flags, pos } = parseArgs(argv.slice(1));
  const dir = pos[0] || '.';
  try {
    switch (cmd) {
      case 'login': return await cmdLogin(flags);
      case 'logout': return cmdLogout();
      case 'register': return await cmdRegister(readConfig(), flags);
      case 'whoami': return await cmdWhoami(readConfig());
      case 'validate': return cmdValidate(dir);
      case 'package': return await cmdPackage(dir, flags);
      case 'publish': return await cmdPublish(dir);
      case 'unpublish': return await cmdUnpublish(readConfig(), pos[0], false);
      case 'republish': return await cmdUnpublish(readConfig(), pos[0], true);
      case undefined:
      case 'help':
      case '--help':
      case '-h': return help();
      default: die(`Unknown command "${cmd}". Run: multilo --help`);
    }
  } catch (e) {
    die(e instanceof Error ? e.message : String(e));
  }
}

main();
