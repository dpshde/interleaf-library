#!/usr/bin/env node
/**
 * Canonical validator and catalog generator for dpshde/interleaf-library.
 *
 * Uses Interleaf's single-source-of-truth Rust/WASM engine (`interleaf` npm package)
 * to validate every pack in `packs.json` and every `.leaf` file under `leaf/`:
 *   - Strict pack manifest schema, unique IDs, valid category, valid `by` actor
 *   - Open license allowlist (Public Domain, CC0, CC BY 4.0, CC BY-SA 4.0; no NC/ND)
 *   - Safe R2 delivery paths matching the Interleaf Worker `/library/*` contract
 *   - Zero orphan `.leaf` files under `leaf/`
 *   - 0 parse errors, 0 parse warnings, and byte-for-byte `format()` idempotency
 *
 * Usage:
 *   node scripts/validate.mjs --check                   # validate packs.json + all leaf/ files
 *   node scripts/validate.mjs --check --check-catalog   # also verify catalog.json + SHA256SUMS.txt
 *   node scripts/validate.mjs --write                   # validate and rewrite catalog.json + SHA256SUMS.txt
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadInterleaf } from "interleaf";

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

const ARTIFACT_CHECKS = [
  { key: "replacementChars", label: "U+FFFD replacement character", re: /\uFFFD/ },
  { key: "htmlEntities", label: "unescaped HTML entity", re: /&(?:amp|lt|gt|quot|apos|nbsp|#\d+|#x[0-9a-f]+);/i },
  { key: "xmlTags", label: "raw XML/HTML tag", re: /<\/?[a-z][a-z0-9]*(?:\s[^>]*)?>/i },
  { key: "badBrackets", label: "triple bracket", re: /\[\[\[|\]\]\]/ },
  { key: "gluedAttributions", label: "glued attribution/sentence", re: /(?<!\.\.)(?<=[a-z])[.?!][A-Z][a-z]{2,}:/ },
];

function scanLeafArtifacts(src) {
  const counts = {
    replacementChars: 0,
    htmlEntities: 0,
    xmlTags: 0,
    badBrackets: 0,
    gluedAttributions: 0,
  };
  let firstHit = null;
  const lines = src.split("\n");
  let inNote = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith("  note:")) {
      inNote = true;
      continue;
    }
    if (inNote && (line.startsWith("    ") || line === "")) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      for (const chk of ARTIFACT_CHECKS) {
        if (chk.re.test(trimmed)) {
          counts[chk.key]++;
          if (!firstHit) {
            firstHit = { line: i + 1, label: chk.label, sample: trimmed.slice(0, 96) };
          }
        }
      }
    } else if (inNote) {
      inNote = false;
    }
  }
  const total =
    counts.replacementChars +
    counts.htmlEntities +
    counts.xmlTags +
    counts.badBrackets +
    counts.gluedAttributions;
  return { total, counts, firstHit };
}

const PACK_ID_RE = /^[a-z0-9][a-z0-9_-]{1,48}$/;
const ACTOR_RE = /^(?:source|human):[a-z0-9][a-z0-9._-]{1,63}$/;
const SAFE_R2_LEAF_RE = /^[a-z0-9_-]+(?:\/[a-zA-Z0-9._-]+){0,2}\.leaf$/;
const OPEN_LICENSE_RE = /(?:public domain|\bcc0\b|cc[- ]by(?:-sa)?\s*4\.0)/i;
const FORBIDDEN_LICENSE_RE = /(?:\bcc[- ]by[^,\n]*-nc\b|\bcc[- ]by[^,\n]*-nd\b|non-?commercial|no-?derivatives|all rights reserved)/i;

function isPublicDomain(license) {
  return /(?:public domain|\bcc0\b)/i.test(license) && !/cc[- ]by/i.test(license);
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

async function main() {
  const args = new Set(process.argv.slice(2));
  const writeMode = args.has("--write");
  const checkCatalog = args.has("--check-catalog");

  const t0 = Date.now();
  const errors = [];

  if (!fs.existsSync(PACKS_PATH)) {
    throw new Error("Missing packs.json at repository root.");
  }
  const manifest = JSON.parse(fs.readFileSync(PACKS_PATH, "utf8"));
  if (!manifest || manifest.version !== 1 || !Array.isArray(manifest.packs) || manifest.packs.length === 0) {
    throw new Error("packs.json must have { version: 1, packs: [...] } with at least one pack.");
  }

  const engine = await loadInterleaf();
  const canonicalOrder = new Map();
  engine.booksCatalog().forEach((b, idx) => canonicalOrder.set(b.code, idx));

  const seenIds = new Set();
  const seenR2Paths = new Set();
  const referencedFiles = new Set();
  const shaLines = [];
  const outPacks = [];

  let totalFiles = 0;
  let totalNotes = 0;
  let totalXrefs = 0;
  let totalChains = 0;
  let totalRawBytes = 0;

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
      entries.push({ rel, abs, bk: null, r2Path });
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
        .map((f) => ({
          file: f,
          bk: f.slice(0, -".leaf".length).toUpperCase(),
        }))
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
        const r2Path = `${r2Dir}/${sf.file}`;
        assertValidR2Path(`${tag} shard ${sf.bk}`, r2Path, errors);
        if (seenR2Paths.has(r2Path)) errors.push(`${tag}: duplicate shard r2Path '${r2Path}'`);
        seenR2Paths.add(r2Path);
        entries.push({ rel, abs: path.join(dirAbs, sf.file), bk: sf.bk, r2Path });
      }
    } else {
      errors.push(`${tag}: kind must be 'single' or 'sharded' (got '${pack.kind}')`);
      continue;
    }

    let pNotes = 0;
    let pXrefs = 0;
    let pChains = 0;
    let pBytes = 0;
    let singleSha = "";
    const booksOut = {};

    for (const e of entries) {
      referencedFiles.add(e.rel);
      const buf = fs.readFileSync(e.abs);
      const src = buf.toString("utf8");
      const sha = crypto.createHash("sha256").update(buf).digest("hex");
      shaLines.push(`${sha}  ${e.rel}`);

      const doc = engine.parse(src);
      const errDiags = doc.diagnostics.filter((d) => d.severity === "error");
      const warnDiags = doc.diagnostics.filter((d) => d.severity === "warning");
      if (errDiags.length > 0) {
        errors.push(`${e.rel}: ${errDiags.length} parse error(s) — first at L${errDiags[0].line}: ${errDiags[0].message}`);
      }
      if (warnDiags.length > 0) {
        errors.push(`${e.rel}: ${warnDiags.length} parse warning(s) — first at L${warnDiags[0].line}: ${warnDiags[0].message}`);
      }
      if (!doc.header?.by) {
        errors.push(`${e.rel}: missing top-level 'by <actor>' header`);
      }

      const formatted = engine.format(src);
      if (formatted !== src) {
        errors.push(`${e.rel}: not formatted canonically (run 'interleaf fmt' before committing)`);
      }

      if (pack.quality === "clean") {
        const audit = scanLeafArtifacts(src);
        if (audit.total > 0 && audit.firstHit) {
          errors.push(
            `${e.rel}: marked quality='clean' but found ${audit.total} hard artifact(s) — first at L${audit.firstHit.line} (${audit.firstHit.label}): ${audit.firstHit.sample}`,
          );
        }
      }

      let fNotes = 0;
      let fXrefs = 0;
      const fChains = doc.chains.length;
      for (const a of doc.artifacts) {
        if (a.kind === "note") fNotes++;
        else if (a.kind === "xref") fXrefs++;
      }

      pNotes += fNotes;
      pXrefs += fXrefs;
      pChains += fChains;
      pBytes += buf.length;
      totalFiles++;

      if (e.bk) {
        booksOut[e.bk] = {
          path: e.rel,
          r2Path: e.r2Path,
          notes: fNotes,
          xrefs: fXrefs,
          chains: fChains,
          rawBytes: buf.length,
          sha256: sha,
        };
      } else {
        singleSha = sha;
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
        ? {
            path: pack.path,
            r2Path: pack.r2Path || `${id}.leaf`,
            sha256: singleSha,
          }
        : {
            bookCount: Object.keys(booksOut).length,
            r2FullPath: pack.r2FullPath || `${id}.leaf`,
            books: booksOut,
          }),
    });
  }

  // Check for orphan `.leaf` files under `leaf/`
  const diskLeafFiles = walkLeafFiles(LEAF_ROOT);
  for (const rel of diskLeafFiles) {
    if (!referencedFiles.has(rel)) {
      errors.push(`Orphan .leaf file not registered in packs.json: '${rel}'`);
    }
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

  // Preserve existing release & sourceSnapshot metadata unless totals/packs changed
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

  if (writeMode) {
    fs.writeFileSync(CATALOG_PATH, catText, "utf8");
    fs.writeFileSync(SHA_PATH, shaText, "utf8");
    console.log(
      `Validated and wrote catalog.json + SHA256SUMS.txt (${outPacks.length} packs, ${totalFiles} files, ${totalNotes} notes, ${totalXrefs} xrefs, ${totalChains} chains in ${Date.now() - t0}ms).`,
    );
    return;
  }

  if (checkCatalog) {
    const existingSha = fs.existsSync(SHA_PATH) ? fs.readFileSync(SHA_PATH, "utf8") : "";
    if (!payloadSame || existingSha !== shaText) {
      console.error("catalog.json or SHA256SUMS.txt is out of sync with packs.json / leaf/. Run `npm run catalog:write`.");
      process.exit(1);
    }
  }

  console.log(
    `OK: ${outPacks.length} packs, ${totalFiles} .leaf files (${totalNotes} notes, ${totalXrefs} xrefs, ${totalChains} chains, 0 errors, 0 warnings, 100% formatter-idempotent in ${Date.now() - t0}ms).`,
  );
}

main().catch((err) => {
  console.error(`validate error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
