#!/usr/bin/env node
/**
 * Canonical validator and catalog generator for dpshde/interleaf-library.
 *
 * Execution engines (identical byte-for-byte Part I semantics):
 *   1. Fast path: native Blood `leaf-turbo` binary (`tools/leaf-turbo`, built from
 *      `dpshde/leaf-blood@v0.17.0`, zero `std.Unsafe`, LPT-balanced across CPU cores)
 *      — validates all 994 `.leaf` files (260 MB) in ~0.3–0.5s with zero `npm ci`.
 *   2. Universal fallback: multi-core Node.js `worker_threads` running Interleaf's
 *      single-source Rust/WASM engine (`interleaf` npm package) — ~1.0–1.5s.
 *
 * Usage:
 *   node scripts/validate.mjs --check                   # validate packs.json + all leaf/ files
 *   node scripts/validate.mjs --check --check-catalog   # also verify catalog.json + SHA256SUMS.txt
 *   node scripts/validate.mjs --write                   # validate and rewrite catalog.json + SHA256SUMS.txt
 */

import { execFileSync, spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Worker } from "node:worker_threads";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PACKS_PATH = path.join(ROOT, "packs.json");
const CATALOG_PATH = path.join(ROOT, "catalog.json");
const SHA_PATH = path.join(ROOT, "SHA256SUMS.txt");
const LEAF_ROOT = path.join(ROOT, "leaf");

const VALID_CATEGORIES = new Set([
  "study-notes",
  "commentaries",
  "church-fathers",
  "creeds",
  "xrefs",
]);

const VALID_QUALITIES = new Set([
  "clean",
  "minor-artifacts",
  "raw-ocr",
]);

const PACK_ID_RE = /^[a-z0-9][a-z0-9_-]{1,48}$/;
const ACTOR_RE = /^(?:source|human):[a-z0-9][a-z0-9._-]{1,63}$/;
const SAFE_R2_LEAF_RE = /^[a-z0-9_-]+(?:\/[a-zA-Z0-9._-]+){0,2}\.leaf$/;
const OPEN_LICENSE_RE = /(?:public domain|\bcc0\b|cc[- ]by(?:-sa)?\s*4\.0)/i;
const FORBIDDEN_LICENSE_RE = /(?:\bcc[- ]by[^,\n]*-nc\b|\bcc[- ]by[^,\n]*-nd\b|non-?commercial|no-?derivatives|all rights reserved)/i;

export function isPublicDomain(license) {
  return /(?:public domain|\bcc0\b)/i.test(license) && !/cc[- ]by/i.test(license);
}

function parseSemver(v) {
  const m = /^(\d+)\.(\d+)\.(\d+)/.exec(String(v ?? "").replace(/^v/, ""));
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0];
}

function cmpSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i];
  }
  return 0;
}

function findBloodBin() {
  if (process.env.BLOOD_BIN && fs.existsSync(process.env.BLOOD_BIN)) {
    return process.env.BLOOD_BIN;
  }
  const which = spawnSync("which", ["blood"], { encoding: "utf8" });
  if (which.status === 0 && which.stdout.trim()) {
    return which.stdout.trim();
  }
  const canaryTc = path.resolve(ROOT, "..", "interleaf-blood", ".toolchain");
  if (fs.existsSync(canaryTc)) {
    const dirs = fs
      .readdirSync(canaryTc, { withFileTypes: true })
      .filter((d) => d.isDirectory() && /^blood-\d+\.\d+\.\d+/.test(d.name))
      .map((d) => d.name)
      .sort((a, b) => cmpSemver(a.slice(6), b.slice(6)));
    for (let i = dirs.length - 1; i >= 0; i--) {
      const bin = path.join(canaryTc, dirs[i], "blood");
      if (fs.existsSync(bin)) return bin;
    }
  }
  return null;
}

export function findLeafTurboBin() {
  if (process.env.LEAF_TURBO_BIN && fs.existsSync(process.env.LEAF_TURBO_BIN)) {
    return process.env.LEAF_TURBO_BIN;
  }
  const turboDir = path.join(ROOT, "tools/leaf-turbo");
  const localBin = path.join(turboDir, "leaf-turbo");
  const hasBin = fs.existsSync(localBin);

  // On CI cache hits, actions/cache already keyed the binary on source hashes.
  if (hasBin && process.env.CI) {
    return localBin;
  }

  const bloodBin = findBloodBin();
  if (hasBin) {
    if (!bloodBin) return localBin;
    const binMtime = fs.statSync(localBin).mtimeMs;
    const srcFiles = ["main.blood", "package.blood", "package.lock"].map((f) => path.join(turboDir, f));
    const stale = srcFiles.some((f) => fs.existsSync(f) && fs.statSync(f).mtimeMs > binMtime);
    if (!stale) return localBin;
  }

  // Blood-first auto-rebuild when sources are newer than binary (or binary not built yet locally)
  if (bloodBin && fs.existsSync(path.join(turboDir, "package.blood"))) {
    const res = spawnSync(bloodBin, ["build", "leaf_turbo.main", "--release", "--opt", "2", "-o", "leaf-turbo"], {
      cwd: turboDir,
      stdio: "pipe",
      encoding: "utf8",
    });
    if (res.status === 0 && fs.existsSync(localBin)) {
      return localBin;
    }
    // Retry once after `blood pkg fetch` if package receipt is missing on a fresh machine
    if (/pkg fetch/i.test(res.stderr || "")) {
      const fetched = spawnSync(bloodBin, ["pkg", "fetch"], { cwd: turboDir, stdio: "pipe" });
      if (fetched.status === 0) {
        const retry = spawnSync(bloodBin, ["build", "leaf_turbo.main", "--release", "--opt", "2", "-o", "leaf-turbo"], {
          cwd: turboDir,
          stdio: "pipe",
        });
        if (retry.status === 0 && fs.existsSync(localBin)) {
          return localBin;
        }
      }
    }
  }

  return hasBin ? localBin : null;
}

function walkLeafFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkLeafFiles(abs, out);
    } else if (entry.name.endsWith(".leaf")) {
      out.push(path.relative(ROOT, abs).split(path.sep).join("/"));
    }
  }
  return out;
}

function assertValidR2Path(label, r2Path, errors) {
  if (!r2Path || r2Path.length <= 5 || r2Path.length > 128 || r2Path.includes("..") || r2Path.includes("//") || !SAFE_R2_LEAF_RE.test(r2Path)) {
    errors.push(`${label}: invalid R2 path '${r2Path}' (must match ${SAFE_R2_LEAF_RE})`);
  }
}

function assertValidUrl(label, raw, errors) {
  if (typeof raw !== "string" || !raw.trim()) {
    errors.push(`${label}: missing URL`);
    return;
  }
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") {
      errors.push(`${label}: URL must use https:// or http:// (got '${raw}')`);
    }
  } catch {
    errors.push(`${label}: invalid URL '${raw}'`);
  }
}

/** Longest-Processing-Time-first greedy bin packing by file byte size for balanced worker shards. */
function partitionBySize(items, nBuckets) {
  const buckets = Array.from({ length: nBuckets }, () => ({ load: 0, items: [] }));
  const sorted = [...items].sort((a, b) => b.size - a.size);
  for (const item of sorted) {
    let minIdx = 0;
    for (let i = 1; i < nBuckets; i++) {
      if (buckets[i].load < buckets[minIdx].load) minIdx = i;
    }
    buckets[minIdx].items.push(item);
    buckets[minIdx].load += item.size;
  }
  return buckets.map((b) => b.items).filter((b) => b.length > 0);
}

async function getCanonicalBookOrder(turboBin) {
  const canonicalOrder = new Map();
  if (turboBin) {
    const lines = execFileSync(turboBin, ["--books"], { encoding: "utf8" })
      .trim()
      .split(/\r?\n/)
      .filter(Boolean);
    lines.forEach((code, idx) => canonicalOrder.set(code, idx));
    return canonicalOrder;
  }
  const { loadInterleaf } = await import("interleaf");
  const engine = await loadInterleaf();
  engine.booksCatalog().forEach((b, idx) => canonicalOrder.set(b.code, idx));
  return canonicalOrder;
}

async function runWithBloodTurbo(turboBin, allEntries, exportJsonlDir) {
  const nWorkers = Math.max(1, Math.min(os.cpus().length || 4, allEntries.length));
  const buckets = partitionBySize(allEntries, nWorkers);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "interleaf-turbo-"));
  try {
    const outputs = await Promise.all(
      buckets.map((bucket, idx) => {
        const mf = path.join(tmpDir, `manifest.${idx}.tsv`);
        const lines = bucket.map((e) =>
          [
            e.abs,
            e.rel,
            e.pack.id,
            e.pack.category,
            e.pack.shortTitle,
            e.pack.quality,
            e.pack.license,
            e.pd ? "1" : "0",
            e.bk || "",
          ].join("\t"),
        );
        fs.writeFileSync(mf, `${lines.join("\n")}\n`, "utf8");
        const args = exportJsonlDir
          ? [
              mf,
              path.join(exportJsonlDir, `notes.${idx}.jsonl`),
              path.join(exportJsonlDir, `xrefs.${idx}.jsonl`),
              path.join(exportJsonlDir, `chains.${idx}.jsonl`),
            ]
          : [mf];
        return new Promise((resolve, reject) => {
          const proc = spawn(turboBin, args, { stdio: ["ignore", "pipe", "pipe"] });
          let out = "";
          let err = "";
          proc.stdout.on("data", (d) => {
            out += d;
          });
          proc.stderr.on("data", (d) => {
            err += d;
          });
          proc.on("error", reject);
          proc.on("close", (code) => {
            if (code !== 0) reject(new Error(`leaf-turbo worker ${idx} exited ${code}: ${err.trim()}`));
            else resolve(out);
          });
        });
      }),
    );

    const byRel = new Map();
    for (const chunk of outputs) {
      for (const line of chunk.split("\n")) {
        if (!line) continue;
        const c = line.split("\t");
        byRel.set(c[0], {
          sha: c[1],
          rawBytes: Number(c[2]),
          notes: Number(c[3]),
          xrefs: Number(c[4]),
          chains: Number(c[5]),
          errCount: Number(c[6]),
          warnCount: Number(c[7]),
          fmtDiff: Number(c[8]) !== 0,
          hasBy: Number(c[9]) !== 0,
          artifactCount: Number(c[10]),
          artifactLine: Number(c[11]),
          artifactLabel: c[12] || "",
          firstErr: c[13] || "",
          firstWarn: c[14] || "",
        });
      }
    }
    return { engineLabel: `Blood leaf-turbo (${buckets.length}w)`, byRel };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

const WASM_WORKER_CODE = `
import crypto from "node:crypto";
import fs from "node:fs";
import { parentPort, workerData } from "node:worker_threads";

const { loadInterleaf } = await import(workerData.interleafUrl);
const engine = await loadInterleaf();

const ARTIFACT_CHECKS = [
  { label: "U+FFFD replacement character", re: /\\uFFFD/ },
  { label: "unescaped HTML entity", re: /&(?:amp|lt|gt|quot|apos|nbsp|#\\d+|#x[0-9a-f]+);/i },
  { label: "raw XML/HTML tag", re: /<\\/?[a-z][a-z0-9]*(?:\\s[^>]*)?>/i },
  { label: "triple bracket", re: /\\[\\[\\[|\\]\\]\\]/ },
  { label: "glued attribution/sentence", re: /(?<!\\.\\.)(?<=[a-z])[.?!][A-Z][a-z]{2,}:/ },
];

function scanArtifacts(src) {
  let count = 0, firstLine = 0, firstLabel = "";
  const lines = src.split("\\n");
  let inNote = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith("  note:")) { inNote = true; continue; }
    if (inNote && (line.startsWith("    ") || line === "")) {
      const t = line.trim();
      if (!t) continue;
      for (const chk of ARTIFACT_CHECKS) {
        if (chk.re.test(t)) {
          count++;
          if (!firstLine) { firstLine = i + 1; firstLabel = chk.label; }
        }
      }
    } else if (inNote) {
      inNote = false;
    }
  }
  return { count, firstLine, firstLabel };
}

const extractBook = (r) => /^([1-4A-Z]{3})\\b/.exec(r || "")?.[1] ?? "";
const notesOut = workerData.notesPath ? fs.createWriteStream(workerData.notesPath) : null;
const xrefsOut = workerData.xrefsPath ? fs.createWriteStream(workerData.xrefsPath) : null;
const chainsOut = workerData.chainsPath ? fs.createWriteStream(workerData.chainsPath) : null;

const rows = [];
for (const e of workerData.entries) {
  const buf = fs.readFileSync(e.abs);
  const src = buf.toString("utf8");
  const sha = crypto.createHash("sha256").update(buf).digest("hex");
  const doc = engine.parse(src);
  const errs = doc.diagnostics.filter((d) => d.severity === "error");
  const warns = doc.diagnostics.filter((d) => d.severity === "warning");
  const fmtDiff = engine.format(src) !== src;
  const art = scanArtifacts(src);
  let fNotes = 0, fXrefs = 0;
  for (const a of doc.artifacts) {
    if (a.kind === "note") {
      fNotes++;
      if (notesOut) {
        notesOut.write(JSON.stringify({
          pack_id: e.packId, category: e.category, work_title: e.shortTitle,
          book: extractBook(a.ref) || e.bk || "", ref: a.ref, by: a.blame.by,
          tags: [...a.tags], inline_refs: [...a.inlineRefs], text: a.text,
          quality: e.quality, license: e.license, public_domain: e.pd,
          leaf_path: e.rel, leaf_line: a.line,
        }) + "\\n");
      }
    } else if (a.kind === "xref") {
      fXrefs++;
      if (xrefsOut) {
        xrefsOut.write(JSON.stringify({
          pack_id: e.packId, category: e.category, work_title: e.shortTitle,
          from_book: extractBook(a.from) || e.bk || "", from_ref: a.from, to_ref: a.to,
          bidirectional: a.bidirectional, rel: a.rel, by: a.blame.by,
          quality: e.quality, license: e.license, public_domain: e.pd,
          leaf_path: e.rel, leaf_line: a.line,
        }) + "\\n");
      }
    }
  }
  if (chainsOut) {
    for (const c of doc.chains) {
      chainsOut.write(JSON.stringify({
        pack_id: e.packId, category: e.category, work_title: e.shortTitle,
        name: c.name, refs: [...c.refs], rel: c.rel, by: c.blame.by,
        quality: e.quality, license: e.license, public_domain: e.pd,
        leaf_path: e.rel, leaf_line: c.line,
      }) + "\\n");
    }
  }
  rows.push([
    e.rel,
    {
      sha,
      rawBytes: buf.length,
      notes: fNotes,
      xrefs: fXrefs,
      chains: doc.chains.length,
      errCount: errs.length,
      warnCount: warns.length,
      fmtDiff,
      hasBy: Boolean(doc.header?.by),
      artifactCount: art.count,
      artifactLine: art.firstLine,
      artifactLabel: art.firstLabel,
      firstErr: errs[0] ? \`L\${errs[0].line} \${errs[0].code}: \${errs[0].message}\` : "",
      firstWarn: warns[0] ? \`L\${warns[0].line} \${warns[0].code}: \${warns[0].message}\` : "",
    },
  ]);
}

await Promise.all([notesOut, xrefsOut, chainsOut].filter(Boolean).map((s) => new Promise((r) => s.end(r))));
parentPort.postMessage(rows);
`;

async function runWithWasmWorkers(allEntries, exportJsonlDir) {
  const nWorkers = Math.max(1, Math.min(os.cpus().length || 4, allEntries.length));
  const buckets = partitionBySize(allEntries, nWorkers);
  const interleafUrl = pathToFileURL(path.join(ROOT, "node_modules/interleaf/index.js")).href;

  const chunks = await Promise.all(
    buckets.map(
      (bucket, idx) =>
        new Promise((resolve, reject) => {
          const workerData = {
            interleafUrl,
            notesPath: exportJsonlDir ? path.join(exportJsonlDir, `notes.${idx}.jsonl`) : null,
            xrefsPath: exportJsonlDir ? path.join(exportJsonlDir, `xrefs.${idx}.jsonl`) : null,
            chainsPath: exportJsonlDir ? path.join(exportJsonlDir, `chains.${idx}.jsonl`) : null,
            entries: bucket.map((e) => ({
              abs: e.abs,
              rel: e.rel,
              bk: e.bk,
              packId: e.pack.id,
              category: e.pack.category,
              shortTitle: e.pack.shortTitle,
              quality: e.pack.quality,
              license: e.pack.license,
              pd: e.pd,
            })),
          };
          const w = new Worker(WASM_WORKER_CODE, { eval: true, workerData });
          w.on("message", resolve);
          w.on("error", reject);
          w.on("exit", (code) => {
            if (code !== 0) reject(new Error(`WASM worker ${idx} exited ${code}`));
          });
        }),
    ),
  );

  const byRel = new Map();
  for (const rows of chunks) {
    for (const [rel, rec] of rows) byRel.set(rel, rec);
  }
  return { engineLabel: `Rust WASM (${buckets.length}w)`, byRel };
}

export async function runLibraryPass(options = {}) {
  const { writeMode = false, checkCatalog = false, exportJsonlDir = null, forceWasm = false } = options;
  const t0 = Date.now();
  const errors = [];

  if (!fs.existsSync(PACKS_PATH)) {
    throw new Error("Missing packs.json at repository root.");
  }
  const manifest = JSON.parse(fs.readFileSync(PACKS_PATH, "utf8"));
  if (!manifest || manifest.version !== 1 || !Array.isArray(manifest.packs) || manifest.packs.length === 0) {
    throw new Error("packs.json must have { version: 1, packs: [...] } with at least one pack.");
  }

  const turboBin = forceWasm ? null : findLeafTurboBin();
  const canonicalOrder = await getCanonicalBookOrder(turboBin);

  const seenIds = new Set();
  const seenR2Paths = new Set();
  const referencedFiles = new Set();
  const packPlans = [];
  const allEntries = [];

  for (const pack of manifest.packs) {
    const id = typeof pack?.id === "string" ? pack.id.trim() : "";
    const tag = `pack '${id || "<missing>"}'`;

    if (!PACK_ID_RE.test(id)) {
      errors.push(`${tag}: id must match ${PACK_ID_RE}`);
      continue;
    }
    if (seenIds.has(id)) {
      errors.push(`${tag}: duplicate pack id`);
      continue;
    }
    seenIds.add(id);

    if (!VALID_CATEGORIES.has(pack.category)) {
      errors.push(`${tag}: invalid category '${pack.category}'`);
    }
    for (const field of ["title", "shortTitle", "author", "description", "license"]) {
      if (typeof pack[field] !== "string" || !pack[field].trim()) {
        errors.push(`${tag}: missing required string field '${field}'`);
      }
    }
    if (typeof pack.by !== "string" || !ACTOR_RE.test(pack.by)) {
      errors.push(`${tag}: 'by' must match ${ACTOR_RE} (got '${pack.by}')`);
    }
    if (typeof pack.quality !== "string" || !VALID_QUALITIES.has(pack.quality)) {
      errors.push(
        `${tag}: 'quality' must be one of clean | minor-artifacts | raw-ocr (got '${pack.quality}')`,
      );
    }
    const qualityNote =
      typeof pack.qualityNote === "string" && pack.qualityNote.trim()
        ? pack.qualityNote.trim()
        : null;
    if (pack.quality && pack.quality !== "clean" && !qualityNote) {
      errors.push(`${tag}: non-clean quality '${pack.quality}' requires a concise 'qualityNote'`);
    }
    if (qualityNote && qualityNote.length > 220) {
      errors.push(`${tag}: 'qualityNote' must be <= 220 chars (got ${qualityNote.length})`);
    }
    if (typeof pack.license === "string") {
      if (!OPEN_LICENSE_RE.test(pack.license) || FORBIDDEN_LICENSE_RE.test(pack.license)) {
        errors.push(`${tag}: license '${pack.license}' is not in the open allowlist (Public Domain, CC0, CC BY 4.0, CC BY-SA 4.0)`);
      }
    }
    assertValidUrl(`${tag} upstreamUrl`, pack.upstreamUrl, errors);
    if (pack.licenseUrl !== null && pack.licenseUrl !== undefined) {
      assertValidUrl(`${tag} licenseUrl`, pack.licenseUrl, errors);
    }

    const pd = isPublicDomain(pack.license || "");
    const entries = [];

    if (pack.kind === "single") {
      const rel = typeof pack.path === "string" ? pack.path.trim() : "";
      if (!rel.startsWith("leaf/") || !rel.endsWith(".leaf") || rel.includes("..")) {
        errors.push(`${tag}: single pack 'path' must be under leaf/*.leaf (got '${rel}')`);
        continue;
      }
      const abs = path.join(ROOT, rel);
      if (!fs.existsSync(abs)) {
        errors.push(`${tag}: missing file '${rel}'`);
        continue;
      }
      const r2Path = pack.r2Path ? String(pack.r2Path) : `${id}.leaf`;
      assertValidR2Path(`${tag} r2Path`, r2Path, errors);
      if (seenR2Paths.has(r2Path)) errors.push(`${tag}: duplicate r2Path '${r2Path}'`);
      seenR2Paths.add(r2Path);
      const entry = { rel, abs, bk: null, r2Path, size: fs.statSync(abs).size, pack, pd };
      entries.push(entry);
      allEntries.push(entry);
    } else if (pack.kind === "sharded") {
      const dirRel = typeof pack.dir === "string" ? pack.dir.trim().replace(/\/+$/, "") : "";
      if (!dirRel.startsWith("leaf/") || dirRel.includes("..")) {
        errors.push(`${tag}: sharded pack 'dir' must be under leaf/<id> (got '${dirRel}')`);
        continue;
      }
      const dirAbs = path.join(ROOT, dirRel);
      if (!fs.existsSync(dirAbs) || !fs.statSync(dirAbs).isDirectory()) {
        errors.push(`${tag}: missing shard directory '${dirRel}'`);
        continue;
      }
      const r2Dir = (pack.r2Dir ? String(pack.r2Dir) : id).replace(/^\/+|\/+$/g, "");
      const r2FullPath = pack.r2FullPath ? String(pack.r2FullPath) : `${id}.leaf`;
      assertValidR2Path(`${tag} r2FullPath`, r2FullPath, errors);
      if (seenR2Paths.has(r2FullPath)) errors.push(`${tag}: duplicate r2FullPath '${r2FullPath}'`);
      seenR2Paths.add(r2FullPath);

      const shardFiles = fs
        .readdirSync(dirAbs)
        .filter((f) => f.endsWith(".leaf"))
        .map((f) => ({ file: f, bk: f.slice(0, -".leaf".length).toUpperCase() }))
        .sort(
          (a, b) =>
            (canonicalOrder.get(a.bk) ?? 999) - (canonicalOrder.get(b.bk) ?? 999) ||
            a.bk.localeCompare(b.bk),
        );

      if (shardFiles.length === 0) {
        errors.push(`${tag}: shard directory '${dirRel}' contains no .leaf files`);
        continue;
      }
      for (const sf of shardFiles) {
        if (!canonicalOrder.has(sf.bk)) {
          errors.push(`${tag}: shard '${dirRel}/${sf.file}' does not use a canonical 3-char USFM book code`);
        }
        const rel = `${dirRel}/${sf.file}`;
        const abs = path.join(dirAbs, sf.file);
        const r2Path = `${r2Dir}/${sf.file}`;
        assertValidR2Path(`${tag} shard ${sf.bk}`, r2Path, errors);
        if (seenR2Paths.has(r2Path)) errors.push(`${tag}: duplicate shard r2Path '${r2Path}'`);
        seenR2Paths.add(r2Path);
        const entry = { rel, abs, bk: sf.bk, r2Path, size: fs.statSync(abs).size, pack, pd };
        entries.push(entry);
        allEntries.push(entry);
      }
    } else {
      errors.push(`${tag}: kind must be 'single' or 'sharded' (got '${pack.kind}')`);
      continue;
    }

    for (const e of entries) referencedFiles.add(e.rel);
    packPlans.push({ pack, id, pd, qualityNote, entries });
  }

  // Check for orphan `.leaf` files under `leaf/`
  for (const rel of walkLeafFiles(LEAF_ROOT)) {
    if (!referencedFiles.has(rel)) {
      errors.push(`Orphan .leaf file not registered in packs.json: '${rel}'`);
    }
  }

  const { engineLabel, byRel } = turboBin
    ? await runWithBloodTurbo(turboBin, allEntries, exportJsonlDir)
    : await runWithWasmWorkers(allEntries, exportJsonlDir);

  const shaLines = [];
  const fileShaMap = new Map();
  const outPacks = [];
  let totalFiles = 0;
  let totalNotes = 0;
  let totalXrefs = 0;
  let totalChains = 0;
  let totalRawBytes = 0;

  for (const plan of packPlans) {
    const { pack, id, pd, qualityNote, entries } = plan;
    let pNotes = 0;
    let pXrefs = 0;
    let pChains = 0;
    let pBytes = 0;
    let singleSha = "";
    const booksOut = {};

    for (const e of entries) {
      const rec = byRel.get(e.rel);
      if (!rec) {
        errors.push(`${e.rel}: missing worker result`);
        continue;
      }
      shaLines.push(`${rec.sha}  ${e.rel}`);
      fileShaMap.set(e.rel, rec.sha);

      if (rec.errCount > 0) {
        errors.push(`${e.rel}: ${rec.errCount} parse error(s) — first at ${rec.firstErr}`);
      }
      if (rec.warnCount > 0) {
        errors.push(`${e.rel}: ${rec.warnCount} parse warning(s) — first at ${rec.firstWarn}`);
      }
      if (!rec.hasBy) {
        errors.push(`${e.rel}: missing top-level 'by <actor>' header`);
      }
      if (rec.fmtDiff) {
        errors.push(`${e.rel}: not formatted canonically (run 'interleaf fmt' before committing)`);
      }
      if (pack.quality === "clean" && rec.artifactCount > 0) {
        errors.push(
          `${e.rel}: marked quality='clean' but found ${rec.artifactCount} hard artifact(s) — first at L${rec.artifactLine} (${rec.artifactLabel})`,
        );
      }

      pNotes += rec.notes;
      pXrefs += rec.xrefs;
      pChains += rec.chains;
      pBytes += rec.rawBytes;
      totalFiles++;

      if (e.bk) {
        booksOut[e.bk] = {
          path: e.rel,
          r2Path: e.r2Path,
          notes: rec.notes,
          xrefs: rec.xrefs,
          chains: rec.chains,
          rawBytes: rec.rawBytes,
          sha256: rec.sha,
        };
      } else {
        singleSha = rec.sha;
      }
    }

    totalNotes += pNotes;
    totalXrefs += pXrefs;
    totalChains += pChains;
    totalRawBytes += pBytes;

    outPacks.push({
      id,
      category: pack.category,
      title: pack.title,
      shortTitle: pack.shortTitle,
      author: pack.author,
      by: pack.by,
      description: pack.description,
      license: pack.license,
      licenseUrl: pack.licenseUrl ?? null,
      publicDomain: pd,
      quality: pack.quality,
      ...(qualityNote ? { qualityNote } : {}),
      upstreamUrl: pack.upstreamUrl,
      kind: pack.kind,
      notes: pNotes,
      xrefs: pXrefs,
      chains: pChains,
      rawBytes: pBytes,
      ...(pack.kind === "single"
        ? { path: pack.path, r2Path: pack.r2Path || `${id}.leaf`, sha256: singleSha }
        : { bookCount: Object.keys(booksOut).length, r2FullPath: pack.r2FullPath || `${id}.leaf`, books: booksOut }),
    });
  }

  if (errors.length > 0) {
    console.error(`Validation failed with ${errors.length} error(s):`);
    for (const err of errors.slice(0, 40)) {
      console.error(`  - ${err}`);
    }
    if (errors.length > 40) {
      console.error(`  ... and ${errors.length - 40} more`);
    }
    process.exit(1);
  }

  shaLines.sort((a, b) => a.slice(66).localeCompare(b.slice(66)));
  const shaText = `${shaLines.join("\n")}\n`;

  let prevCat = null;
  if (fs.existsSync(CATALOG_PATH)) {
    try {
      prevCat = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));
    } catch {
      prevCat = null;
    }
  }

  const nextTotals = {
    packs: outPacks.length,
    publicDomainPacks: outPacks.filter((p) => p.publicDomain).length,
    cleanPacks: outPacks.filter((p) => p.quality === "clean").length,
    files: totalFiles,
    notes: totalNotes,
    xrefs: totalXrefs,
    chains: totalChains,
    rawBytes: totalRawBytes,
  };

  const payloadSame =
    prevCat &&
    JSON.stringify(prevCat.totals) === JSON.stringify(nextTotals) &&
    JSON.stringify(prevCat.packs) === JSON.stringify(outPacks);

  const nextCatalog = {
    version: 1,
    release: prevCat?.release ?? `v${new Date().toISOString().slice(0, 7).replace("-", ".")}`,
    sourceSnapshot: payloadSame && prevCat?.sourceSnapshot ? prevCat.sourceSnapshot : new Date().toISOString(),
    format: "interleaf (.leaf) Part I v1.0-rc1",
    specUrl: "https://github.com/dpshde/interleaf/blob/main/SPEC.md",
    totals: nextTotals,
    packs: outPacks,
  };
  const catText = `${JSON.stringify(nextCatalog, null, 2)}\n`;

  const elapsedMs = Date.now() - t0;

  if (writeMode) {
    fs.writeFileSync(CATALOG_PATH, catText, "utf8");
    fs.writeFileSync(SHA_PATH, shaText, "utf8");
  } else if (checkCatalog) {
    const existingSha = fs.existsSync(SHA_PATH) ? fs.readFileSync(SHA_PATH, "utf8") : "";
    if (!payloadSame || existingSha !== shaText) {
      console.error("catalog.json or SHA256SUMS.txt is out of sync with packs.json / leaf/. Run `npm run catalog:write`.");
      process.exit(1);
    }
  }

  return {
    engineLabel,
    elapsedMs,
    catalog: nextCatalog,
    catText,
    shaText,
    fileShaMap,
    outPacks,
    totals: nextTotals,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = new Set(process.argv.slice(2));
  const writeMode = args.has("--write");
  const checkCatalog = args.has("--check-catalog");
  const forceWasm = args.has("--wasm");
  runLibraryPass({ writeMode, checkCatalog, forceWasm })
    .then((res) => {
      const t = res.totals;
      if (writeMode) {
        console.log(
          `Validated and wrote catalog.json + SHA256SUMS.txt (${t.packs} packs, ${t.files} files, ${t.notes} notes, ${t.xrefs} xrefs, ${t.chains} chains via ${res.engineLabel} in ${res.elapsedMs}ms).`,
        );
      } else {
        console.log(
          `OK: ${t.packs} packs, ${t.files} .leaf files (${t.notes} notes, ${t.xrefs} xrefs, ${t.chains} chains, 0 errors, 0 warnings, 100% formatter-idempotent via ${res.engineLabel} in ${res.elapsedMs}ms).`,
        );
      }
    })
    .catch((err) => {
      console.error(`validate error: ${err instanceof Error ? err.message : String(err)}`);
      process.exit(1);
    });
}
