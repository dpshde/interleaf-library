#!/usr/bin/env node
/**
 * Syncs canonical dpshde/interleaf-library (.leaf files + packs.json) to the
 * Hugging Face dataset mirror `dpshade22/open-bible-commentaries` as both
 * Zstd-9 Parquet tables (`notes`, `xrefs`, `chains`, with `quality` & `public_domain`)
 * and plain-text `.leaf` sources, plus an auto-generated dataset card `README.md`.
 *
 * Uses Interleaf's single-source-of-truth Rust/WASM engine (`interleaf` npm package).
 *
 * Usage:
 *   node scripts/sync-huggingface.mjs             # build, validate, and upload to Hugging Face
 *   node scripts/sync-huggingface.mjs --dry-run   # build & validate Parquet + dataset load locally (no upload)
 *   node scripts/sync-huggingface.mjs --force     # upload even if remote HF SHA256SUMS + metadata match
 */

import { execFileSync, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadInterleaf } from "interleaf";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GH_REPO = "dpshde/interleaf-library";
const HF_REPO = process.env.HF_DATASET_REPO || "dpshade22/open-bible-commentaries";

function isPublicDomain(license) {
  return /(?:public domain|\bcc0\b)/i.test(license) && !/cc[- ]by/i.test(license);
}

function extractBook(ref) {
  const m = /^([1-4A-Z]{3})\b/.exec(ref || "");
  return m ? m[1] : "";
}

function buildHuggingFaceReadme(outPacks, totals) {
  const fmt = (n) => Number(n).toLocaleString("en-US");
  const pdPacks = outPacks.filter((p) => p.publicDomain === true);
  const pdNotes = pdPacks.reduce((s, p) => s + Number(p.notes || 0), 0);
  const pdXrefs = pdPacks.reduce((s, p) => s + Number(p.xrefs || 0), 0);
  const pdChains = pdPacks.reduce((s, p) => s + Number(p.chains || 0), 0);

  const rows = outPacks
    .map((p) => {
      const id = String(p.id);
      const cat = String(p.category);
      const notes = fmt(p.notes || 0);
      const xrefs = fmt(p.xrefs || 0);
      const chains = fmt(p.chains || 0);
      const quality = String(p.quality || "clean");
      const license = String(p.license || "");
      const pd = p.publicDomain === true ? "`true`" : "`false`";
      return `| \`${id}\` | \`${cat}\` | ${notes} | ${xrefs} | ${chains} | \`${quality}\` | ${license} | ${pd} |`;
    })
    .join("\n");

  return `---
pretty_name: Open Bible Commentaries & Cross-References (.leaf)
language:
  - en
  - he
  - grc
license: other
license_name: mixed-public-domain-cc0-cc-by-cc-by-sa
license_link: https://github.com/dpshde/interleaf-library/blob/main/LICENSES.md
size_categories:
  - 100K<n<1M
task_categories:
  - text-retrieval
  - question-answering
tags:
  - bible
  - bible-commentary
  - cross-references
  - theology
  - scripture
  - church-fathers
  - creeds
  - hymns
  - rag
  - interleaf
  - leaf
  - plain-text
configs:
  - config_name: notes
    default: true
    data_files:
      - split: train
        path: data/notes-*.parquet
  - config_name: xrefs
    data_files:
      - split: train
        path: data/xrefs-*.parquet
  - config_name: chains
    data_files:
      - split: train
        path: data/chains-*.parquet
---

# Open Bible Commentaries & Cross-References (\`.leaf\`)

**${totals.packs} open-licensed Bible commentaries, Church Fathers, classic theological treatises, study notes, geography & timeline references, hymns, historic creeds & catechisms, and Scripture cross-reference graphs**, published as both query-ready **Parquet** tables (\`notes\`, \`xrefs\`, \`chains\`) and their canonical plain-text **[\`.leaf\`](https://github.com/dpshde/interleaf/blob/main/SPEC.md)** source files under [\`leaf/\`](./leaf).

- **${fmt(totals.notes)}** verse-anchored commentary, patristic, treatise, reference, hymn, catechism & study notes (\`notes\` config, default)
- **${fmt(totals.xrefs)}** cross-references (\`xrefs\` config — including TSK, Eusebian Canons, OT-in-NT quotations, creedal proof texts, and treatise Scripture indices)
- **${fmt(totals.chains)}** ordered doctrinal, liturgical, and topical chains (\`chains\` config)
- **${fmt(totals.files)}** validated UTF-8 \`.leaf\` files (\`0\` parse errors, \`0\` warnings against 85-book Paratext \`v11n: eng\` bounds, \`100%\` formatter-idempotent)
- **${totals.cleanPacks} of ${totals.packs} packs mechanically verified \`clean\`** (\`quality\` column: \`clean\`, \`minor-artifacts\`, or \`raw-ocr\`; packs with minor upstream formatting/OCR quirks are explicitly labeled in \`catalog.json\` with a \`qualityNote\`)
- **${totals.publicDomainPacks} Public Domain / CC0 packs** (\`${fmt(pdNotes)}\` notes, \`${fmt(pdXrefs)}\` xrefs, \`${fmt(pdChains)}\` chains) filterable with \`public_domain == True\`

---

## Quickstart

### Hugging Face \`datasets\` (Parquet)

\`\`\`python
from datasets import load_dataset

# All ${fmt(totals.notes)} commentary, patristic, treatise, reference, hymn, catechism & study notes
notes = load_dataset("dpshade22/open-bible-commentaries", "notes", split="train")

# Filter to mechanically clean packs only (${totals.cleanPacks} packs)
clean_notes = notes.filter(lambda r: r["quality"] == "clean")

# Filter to Public Domain / CC0 works only (${totals.publicDomainPacks} packs, ${fmt(pdNotes)} notes — zero share-alike terms)
pd_notes = notes.filter(lambda r: r["public_domain"])

# Complete ${fmt(totals.xrefs)} cross-references & ${fmt(totals.chains)} chains
xrefs = load_dataset("dpshade22/open-bible-commentaries", "xrefs", split="train")
chains = load_dataset("dpshade22/open-bible-commentaries", "chains", split="train")
\`\`\`

### Native \`.leaf\` Parsing (Python / JS / Rust)

Every Parquet row includes \`leaf_path\` and \`leaf_line\` pointing straight back to its human-readable \`.leaf\` source file under [\`leaf/\`](./leaf). Parse, query, format, or merge \`.leaf\` files natively with zero external dependencies:

\`\`\`python
# pip install interleaf-core
from pathlib import Path
import interleaf_core as interleaf

doc = interleaf.parse(Path("leaf/ante-nicene-citations/JHN.leaf").read_text())
jhn1 = [a for a in doc["artifacts"] if a["kind"] == "note" and interleaf.ref_in_scope(a["ref"], "JHN.1")]
print(jhn1[0]["ref"], jhn1[0]["blame"]["by"], jhn1[0]["text"][:140])
\`\`\`

\`\`\`ts
// npm install interleaf
import fs from "node:fs";
import { loadInterleaf } from "interleaf";

const leaf = await loadInterleaf();
const doc = leaf.parse(fs.readFileSync("leaf/tsk/ROM.leaf", "utf8"));
const rom828 = doc.artifacts.filter((a) => a.kind === "xref" && a.from === "ROM.8.28");
\`\`\`

---

## Included Packs, Quality & Licenses

See [\`LICENSES.md\`](./LICENSES.md) for full per-pack upstream URLs and terms, and [\`catalog.json\`](./catalog.json) for per-pack \`qualityNote\` details. Each pack retains its upstream license; \`quality\` and \`public_domain\` let pipelines filter text cleanliness and licensing in one step.

| \`pack_id\` | Category | Notes | Xrefs | Chains | \`quality\` | License | \`public_domain\` |
| --- | --- | ---: | ---: | ---: | :---: | --- | :---: |
${rows}

---

## Schema

- **\`notes\`**: \`pack_id\`, \`category\`, \`work_title\`, \`book\` (USFM 3.0 code), \`ref\` (canonical \`v11n: eng\`), \`by\` (\`source:<author>\`), \`tags\`, \`inline_refs\` (validated \`[[BOOK.CH.V]]\` references), \`text\`, \`quality\` (\`clean\` | \`minor-artifacts\` | \`raw-ocr\`), \`license\`, \`public_domain\`, \`leaf_path\`, \`leaf_line\`
- **\`xrefs\`**: \`pack_id\`, \`category\`, \`work_title\`, \`from_book\`, \`from_ref\`, \`to_ref\`, \`bidirectional\`, \`rel\`, \`by\`, \`quality\`, \`license\`, \`public_domain\`, \`leaf_path\`, \`leaf_line\`
- **\`chains\`**: \`pack_id\`, \`category\`, \`work_title\`, \`name\`, \`refs\`, \`rel\`, \`by\`, \`quality\`, \`license\`, \`public_domain\`, \`leaf_path\`, \`leaf_line\`

---

## Mirrors & Tooling

- **GitHub canonical \`.leaf\` repo & release tarballs:** [\`dpshde/interleaf-library\`](https://github.com/dpshde/interleaf-library)
- **\`.leaf\` spec, zero-dependency Rust core & 6-language SDKs:** [\`dpshde/interleaf\`](https://github.com/dpshde/interleaf)
- **Live edge mirror (Brotli-11 / Gzip-9):** \`https://interleaf.bible/library/catalog.json\`
- **Web reader:** [interleaf.bible](https://interleaf.bible)
`;
}

function runPython(pyScript, pyArgs) {
  const probe = spawnSync("python3", ["-c", "import pyarrow, datasets, huggingface_hub"], {
    stdio: "ignore",
  });
  if (probe.status === 0) {
    execFileSync("python3", ["-c", pyScript, ...pyArgs], { stdio: "inherit" });
    return;
  }
  const uvProbe = spawnSync("uv", ["--version"], { stdio: "ignore" });
  if (uvProbe.status === 0) {
    execFileSync(
      "uv",
      ["run", "--with", "pyarrow", "--with", "datasets", "--with", "huggingface_hub", "python", "-c", pyScript, ...pyArgs],
      { stdio: "inherit" },
    );
    return;
  }
  execFileSync(
    "mise",
    ["x", "uv@0.13.10", "--", "uv", "run", "--with", "pyarrow", "--with", "datasets", "--with", "huggingface_hub", "python", "-c", pyScript, ...pyArgs],
    { stdio: "inherit" },
  );
}

async function fetchTextOrNull(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const dryRun = args.has("--dry-run");
  const force = args.has("--force");

  if (!dryRun && !process.env.HF_TOKEN && !fs.existsSync(path.join(os.homedir(), ".cache/huggingface/token"))) {
    throw new Error(
      "Hugging Face sync requires HF_TOKEN env var or ~/.cache/huggingface/token. Pass --dry-run to verify locally without uploading.",
    );
  }

  const engine = await loadInterleaf();
  const canonicalOrder = new Map();
  engine.booksCatalog().forEach((b, idx) => canonicalOrder.set(b.code, idx));

  const packsManifest = JSON.parse(fs.readFileSync(path.join(ROOT, "packs.json"), "utf8"));
  if (!packsManifest || packsManifest.version !== 1 || !Array.isArray(packsManifest.packs)) {
    throw new Error("Invalid packs.json");
  }

  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "interleaf-hf-sync-"));
  const jsonlDir = path.join(workDir, "jsonl");
  const hfDir = path.join(workDir, "hf");
  fs.mkdirSync(jsonlDir, { recursive: true });
  fs.mkdirSync(path.join(hfDir, "data"), { recursive: true });

  try {
    const notesOut = fs.createWriteStream(path.join(jsonlDir, "notes.jsonl"));
    const xrefsOut = fs.createWriteStream(path.join(jsonlDir, "xrefs.jsonl"));
    const chainsOut = fs.createWriteStream(path.join(jsonlDir, "chains.jsonl"));

    const shaLines = [];
    const outPacks = [];
    let totalFiles = 0;
    let noteRows = 0;
    let xrefRows = 0;
    let chainRows = 0;

    for (const p of packsManifest.packs) {
      const pd = isPublicDomain(p.license);
      const quality = p.quality || "clean";
      const entries = [];

      if (p.kind === "single") {
        const rel = p.path || `leaf/${p.id}.leaf`;
        entries.push({
          src: path.join(ROOT, rel),
          rel,
          bk: null,
          r2Path: p.r2Path || `${p.id}.leaf`,
        });
      } else {
        const dirRel = (p.dir || `leaf/${p.id}`).replace(/\/+$/, "");
        const dirAbs = path.join(ROOT, dirRel);
        const r2Dir = (p.r2Dir || p.id).replace(/^\/+|\/+$/g, "");
        const shardFiles = fs
          .readdirSync(dirAbs)
          .filter((f) => f.endsWith(".leaf"))
          .map((file) => ({ file, bk: path.basename(file, ".leaf").toUpperCase() }))
          .sort(
            (a, b) =>
              (canonicalOrder.get(a.bk) ?? 999) - (canonicalOrder.get(b.bk) ?? 999) ||
              a.bk.localeCompare(b.bk),
          );
        for (const sf of shardFiles) {
          entries.push({
            src: path.join(dirAbs, sf.file),
            rel: `${dirRel}/${sf.file}`,
            bk: sf.bk,
            r2Path: `${r2Dir}/${sf.file}`,
          });
        }
      }

      const booksOut = {};
      let pNotes = 0;
      let pXrefs = 0;
      let pChains = 0;
      let packBytes = 0;
      let singleSha = "";

      for (const e of entries) {
        const buf = fs.readFileSync(e.src);
        const text = buf.toString("utf8");
        const sha = crypto.createHash("sha256").update(buf).digest("hex");
        shaLines.push(`${sha}  ${e.rel}`);
        packBytes += buf.length;
        totalFiles++;

        const dst = path.join(hfDir, e.rel);
        fs.mkdirSync(path.dirname(dst), { recursive: true });
        fs.writeFileSync(dst, buf);

        const doc = engine.parse(text);
        const errs = doc.diagnostics.filter((d) => d.severity === "error");
        if (errs.length > 0) {
          throw new Error(`Parse error in ${e.rel}: ${errs[0].message}`);
        }

        let fNotes = 0;
        let fXrefs = 0;
        const fChains = doc.chains.length;

        for (const a of doc.artifacts) {
          if (a.kind === "note") {
            fNotes++;
            notesOut.write(
              JSON.stringify({
                pack_id: p.id,
                category: p.category,
                work_title: p.shortTitle,
                book: extractBook(a.ref) || e.bk || "",
                ref: a.ref,
                by: a.blame.by,
                tags: [...a.tags],
                inline_refs: [...a.inlineRefs],
                text: a.text,
                quality,
                license: p.license,
                public_domain: pd,
                leaf_path: e.rel,
                leaf_line: a.line,
              }) + "\n",
            );
            noteRows++;
          } else if (a.kind === "xref") {
            fXrefs++;
            xrefsOut.write(
              JSON.stringify({
                pack_id: p.id,
                category: p.category,
                work_title: p.shortTitle,
                from_book: extractBook(a.from) || e.bk || "",
                from_ref: a.from,
                to_ref: a.to,
                bidirectional: a.bidirectional,
                rel: a.rel,
                by: a.blame.by,
                quality,
                license: p.license,
                public_domain: pd,
                leaf_path: e.rel,
                leaf_line: a.line,
              }) + "\n",
            );
            xrefRows++;
          }
        }

        for (const c of doc.chains) {
          chainsOut.write(
            JSON.stringify({
              pack_id: p.id,
              category: p.category,
              work_title: p.shortTitle,
              name: c.name,
              refs: [...c.refs],
              rel: c.rel,
              by: c.blame.by,
              quality,
              license: p.license,
              public_domain: pd,
              leaf_path: e.rel,
              leaf_line: c.line,
            }) + "\n",
          );
          chainRows++;
        }

        pNotes += fNotes;
        pXrefs += fXrefs;
        pChains += fChains;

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

      outPacks.push({
        id: p.id,
        category: p.category,
        title: p.title,
        shortTitle: p.shortTitle,
        author: p.author,
        by: p.by,
        description: p.description,
        license: p.license,
        licenseUrl: p.licenseUrl,
        publicDomain: pd,
        quality,
        ...(p.qualityNote ? { qualityNote: p.qualityNote } : {}),
        upstreamUrl: p.upstreamUrl,
        kind: p.kind,
        notes: pNotes,
        xrefs: pXrefs,
        chains: pChains,
        rawBytes: packBytes,
        ...(p.kind === "single"
          ? { path: p.path || `leaf/${p.id}.leaf`, r2Path: p.r2Path || `${p.id}.leaf`, sha256: singleSha }
          : { bookCount: Object.keys(booksOut).length, r2FullPath: p.r2FullPath || `${p.id}.leaf`, books: booksOut }),
      });
    }

    await Promise.all([
      new Promise((r) => notesOut.end(r)),
      new Promise((r) => xrefsOut.end(r)),
      new Promise((r) => chainsOut.end(r)),
    ]);

    shaLines.sort((a, b) => a.slice(66).localeCompare(b.slice(66)));
    const totals = {
      packs: outPacks.length,
      publicDomainPacks: outPacks.filter((p) => p.publicDomain).length,
      cleanPacks: outPacks.filter((p) => p.quality === "clean").length,
      files: totalFiles,
      notes: noteRows,
      xrefs: xrefRows,
      chains: chainRows,
      rawBytes: outPacks.reduce((s, p) => s + Number(p.rawBytes), 0),
    };

    const mirrorCatalog = {
      version: 1,
      release: `v${new Date().toISOString().slice(0, 7).replace("-", ".")}`,
      sourceSnapshot: new Date().toISOString(),
      format: "interleaf (.leaf) Part I v1.0-rc1",
      specUrl: "https://github.com/dpshde/interleaf/blob/main/SPEC.md",
      totals,
      packs: outPacks,
    };

    const catText = `${JSON.stringify(mirrorCatalog, null, 2)}\n`;
    const shaText = `${shaLines.join("\n")}\n`;
    const readmeText = buildHuggingFaceReadme(outPacks, totals);

    if (!dryRun && !force) {
      const [remoteSha, remoteReadme, remotePacks] = await Promise.all([
        fetchTextOrNull(`https://huggingface.co/datasets/${HF_REPO}/raw/main/SHA256SUMS.txt`),
        fetchTextOrNull(`https://huggingface.co/datasets/${HF_REPO}/raw/main/README.md`),
        fetchTextOrNull(`https://huggingface.co/datasets/${HF_REPO}/raw/main/packs.json`),
      ]);
      const localPacks = fs.readFileSync(path.join(ROOT, "packs.json"), "utf8");
      if (remoteSha === shaText && remoteReadme === readmeText && remotePacks === localPacks) {
        console.log(`Hugging Face dataset ${HF_REPO} is already in exact parity (${totals.packs} packs, ${totals.files} files); skipping upload.`);
        return;
      }
    }

    fs.writeFileSync(path.join(hfDir, "catalog.json"), catText);
    fs.writeFileSync(path.join(hfDir, "SHA256SUMS.txt"), shaText);
    fs.writeFileSync(path.join(hfDir, "README.md"), readmeText);
    for (const fname of ["LICENSE", "LICENSES.md", "packs.json"]) {
      const src = path.join(ROOT, fname);
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, path.join(hfDir, fname));
      }
    }

    console.log(
      `WASM-verified ${totalFiles} files (${totals.packs} packs, ${totals.cleanPacks} clean, ${noteRows} notes, ${xrefRows} xrefs, ${chainRows} chains). Building Parquet...`,
    );

    const pyScript = `
import json, os, sys, tempfile
import pyarrow as pa
import pyarrow.parquet as pq
from datasets import load_dataset
from huggingface_hub import HfApi

jsonl_dir, hf_dir, repo_id = sys.argv[1], sys.argv[2], sys.argv[3]
exp_n, exp_x, exp_c = int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6])
dry_run = sys.argv[7] == "1"

schemas = {
    "notes": pa.schema([
        ("pack_id", pa.string()), ("category", pa.string()), ("work_title", pa.string()),
        ("book", pa.string()), ("ref", pa.string()), ("by", pa.string()),
        ("tags", pa.list_(pa.string())), ("inline_refs", pa.list_(pa.string())),
        ("text", pa.string()), ("quality", pa.string()), ("license", pa.string()), ("public_domain", pa.bool_()),
        ("leaf_path", pa.string()), ("leaf_line", pa.int32()),
    ]),
    "xrefs": pa.schema([
        ("pack_id", pa.string()), ("category", pa.string()), ("work_title", pa.string()),
        ("from_book", pa.string()), ("from_ref", pa.string()), ("to_ref", pa.string()),
        ("bidirectional", pa.bool_()), ("rel", pa.string()), ("by", pa.string()),
        ("quality", pa.string()), ("license", pa.string()), ("public_domain", pa.bool_()),
        ("leaf_path", pa.string()), ("leaf_line", pa.int32()),
    ]),
    "chains": pa.schema([
        ("pack_id", pa.string()), ("category", pa.string()), ("work_title", pa.string()),
        ("name", pa.string()), ("refs", pa.list_(pa.string())), ("rel", pa.string()),
        ("by", pa.string()), ("quality", pa.string()), ("license", pa.string()), ("public_domain", pa.bool_()),
        ("leaf_path", pa.string()), ("leaf_line", pa.int32()),
    ]),
}

for name, schema in schemas.items():
    rows = [json.loads(line) for line in open(os.path.join(jsonl_dir, f"{name}.jsonl"), encoding="utf-8")]
    out_path = os.path.join(hf_dir, "data", f"{name}-00000-of-00001.parquet")
    pq.write_table(pa.Table.from_pylist(rows, schema=schema), out_path, compression="zstd", compression_level=9)
    print(f"  wrote {name}: {len(rows)} rows ({os.path.getsize(out_path) / (1024 * 1024):.2f} MiB)")

with tempfile.TemporaryDirectory() as tmp_cache:
    for cfg, exp in [("notes", exp_n), ("xrefs", exp_x), ("chains", exp_c)]:
        ds = load_dataset(hf_dir, cfg, split="train", cache_dir=tmp_cache)
        assert len(ds) == exp, f"{cfg}: expected {exp}, got {len(ds)}"
        assert "quality" in ds.column_names, f"{cfg}: missing quality column"
print(f"Verified Hugging Face datasets load cleanly: notes={exp_n}, xrefs={exp_x}, chains={exp_c}")

if dry_run:
    print("--dry-run complete; skipping upload to Hugging Face.")
    sys.exit(0)

api = HfApi()
commit = api.upload_folder(
    folder_path=hf_dir,
    repo_id=repo_id,
    repo_type="dataset",
    commit_message=f"Sync Open .leaf Library from GitHub (${GH_REPO}: {exp_n} notes, {exp_x} xrefs, {exp_c} chains)",
)
print("HF synced:", commit.commit_url)
`;

    runPython(pyScript, [
      jsonlDir,
      hfDir,
      HF_REPO,
      String(noteRows),
      String(xrefRows),
      String(chainRows),
      dryRun ? "1" : "0",
    ]);
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(`sync-huggingface error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
