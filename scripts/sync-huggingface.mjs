#!/usr/bin/env node
/**
 * Single-pass validator + Zstd Parquet builder + delta-only Hugging Face publisher
 * for `dpshde/interleaf-library` -> `dpshade22/open-bible-commentaries`.
 *
 * Optimizations:
 *   1. Fused single pass via `validate.mjs` (Blood `leaf-turbo` ~0.4–1.3s or multi-core
 *      Rust/WASM fallback ~1.5s) — validates, hashes, writes catalog, AND streams sharded JSONL.
 *   2. Multi-threaded C++ `pyarrow.json.read_json` (~120ms for 325k notes, 22x faster than Python `json.loads`).
 *   3. Zero `datasets` dependency — verifies Parquet row counts + schemas via `pyarrow.parquet.read_metadata` (~2ms).
 *   4. Delta-only `HfApi.create_commit` (diffing local vs remote `SHA256SUMS.txt` and Parquet SHA-256s)
 *      with `HF_XET_HIGH_PERFORMANCE=1` — skips re-uploading unchanged `.leaf` and `.parquet` files!
 *
 * Usage:
 *   node scripts/sync-huggingface.mjs             # validate + build Parquet + delta-sync HF
 *   node scripts/sync-huggingface.mjs --write     # also refresh local catalog.json + SHA256SUMS.txt in same pass
 *   node scripts/sync-huggingface.mjs --dry-run   # build & verify Parquet locally (no HF upload)
 *   node scripts/sync-huggingface.mjs --force     # upload even if remote HF SHA256SUMS + metadata match
 */

import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runLibraryPass } from "./validate.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GH_REPO = "dpshde/interleaf-library";
const HF_REPO = process.env.HF_DATASET_REPO || "dpshade22/open-bible-commentaries";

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

### Live Zero-Auth HTTP QL API & Public MCP (Zero Download / Zero Login)

Query all ${totals.packs} packs, 31,086 BSB/KJV+Strong's verses, 13,282 Greek/Hebrew Strong's entries, and word-level interlinear alignments directly via REST or connect any LLM client to **\`https://interleaf.bible/mcp/public\`** (zero-auth Streamable HTTP MCP). Full docs: [interleaf.bible/docs/automate/library-api](https://interleaf.bible/docs/automate/library-api) · [OpenAPI 3.1](https://interleaf.bible/openapi.json).

\`\`\`bash
# Merged commentary, patristics, creeds & TSK on Romans 8:28 (JSON or ?format=leaf)
curl -sS "https://interleaf.bible/v1/library/passage/ROM.8.28?format=leaf&packs=john-calvin,tsk"

# Full Interleaf QL: BSB+Strong's verses, 49-pack commentaries, whole-Bible chains & typed NT -> OT xrefs
curl -sS --get --data-urlencode 'q=verses where ref in ROM.8 and strongs = G4151' \\
  "https://interleaf.bible/v1/library/query"
curl -sS --get --data-urlencode 'q=notes where ref in ROM.8 and text contains "adoption" group by by' \\
  "https://interleaf.bible/v1/library/query"
curl -sS --get --data-urlencode 'q=xrefs where NT -> OT and rel = fulfills limit 50' \\
  "https://interleaf.bible/v1/library/query"

# Greek/Hebrew Strong's lexicon & word-level BSB/KJV interlinear
curl -sS "https://interleaf.bible/v1/library/lexicon/G5485"
curl -sS "https://interleaf.bible/v1/library/interlinear/ROM.8.28"
\`\`\`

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

function parseShaMap(text) {
  const map = new Map();
  if (!text) return map;
  for (const line of text.split(/\r?\n/)) {
    if (line.length < 67) continue;
    const sha = line.slice(0, 64);
    const rel = line.slice(66).trim();
    if (sha && rel) map.set(rel, sha);
  }
  return map;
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

function runPython(pyScript, pyArgs) {
  const env = { ...process.env, HF_XET_HIGH_PERFORMANCE: "1" };
  const pyBin = process.env.HF_SYNC_PYTHON || "python3";
  const probe = spawnSync(pyBin, ["-c", "import pyarrow, huggingface_hub"], { stdio: "ignore" });
  if (probe.status === 0) {
    execFileSync(pyBin, ["-c", pyScript, ...pyArgs], { stdio: "inherit", env });
    return;
  }
  const uvProbe = spawnSync("uv", ["--version"], { stdio: "ignore" });
  if (uvProbe.status === 0) {
    execFileSync(
      "uv",
      ["run", "--with", "pyarrow", "--with", "huggingface_hub", "python", "-c", pyScript, ...pyArgs],
      { stdio: "inherit", env },
    );
    return;
  }
  execFileSync(
    "mise",
    ["x", "uv@0.13.10", "--", "uv", "run", "--with", "pyarrow", "--with", "huggingface_hub", "python", "-c", pyScript, ...pyArgs],
    { stdio: "inherit", env },
  );
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const dryRun = args.has("--dry-run");
  const force = args.has("--force");
  const writeCatalog = args.has("--write");
  const skipHf = args.has("--skip-hf");

  if (!dryRun && !skipHf && !process.env.HF_TOKEN && !fs.existsSync(path.join(os.homedir(), ".cache/huggingface/token"))) {
    throw new Error(
      "Hugging Face sync requires HF_TOKEN env var or ~/.cache/huggingface/token. Pass --dry-run to verify locally without uploading.",
    );
  }

  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "interleaf-hf-sync-"));
  const jsonlDir = path.join(workDir, "jsonl");
  const stageDir = path.join(workDir, "stage");
  fs.mkdirSync(jsonlDir, { recursive: true });
  fs.mkdirSync(path.join(stageDir, "data"), { recursive: true });

  try {
    // 1. Single fused pass: validate + format-idempotency + artifact-scan + SHA-256 + catalog + sharded JSONL
    const pass = await runLibraryPass({
      writeMode: writeCatalog,
      exportJsonlDir: skipHf ? null : jsonlDir,
    });
    const { totals, outPacks, catText, shaText, fileShaMap, engineLabel, elapsedMs } = pass;
    console.log(
      `Validated ${totals.files} files (${totals.packs} packs, ${totals.cleanPacks} clean, ${totals.notes} notes, ${totals.xrefs} xrefs, ${totals.chains} chains) via ${engineLabel} in ${elapsedMs}ms.`,
    );
    if (skipHf) return;

    const readmeText = buildHuggingFaceReadme(outPacks, totals);
    const localPacksText = fs.readFileSync(path.join(ROOT, "packs.json"), "utf8");
    const localLicensesText = fs.existsSync(path.join(ROOT, "LICENSES.md"))
      ? fs.readFileSync(path.join(ROOT, "LICENSES.md"), "utf8")
      : "";
    const localLicenseText = fs.existsSync(path.join(ROOT, "LICENSE"))
      ? fs.readFileSync(path.join(ROOT, "LICENSE"), "utf8")
      : "";

    // 2. Fetch remote HF metadata in parallel for delta-only commit calculation
    const [remoteShaText, remoteReadmeText, remotePacksText, remoteLicensesText] = dryRun
      ? [null, null, null, null]
      : await Promise.all([
          fetchTextOrNull(`https://huggingface.co/datasets/${HF_REPO}/raw/main/SHA256SUMS.txt`),
          fetchTextOrNull(`https://huggingface.co/datasets/${HF_REPO}/raw/main/README.md`),
          fetchTextOrNull(`https://huggingface.co/datasets/${HF_REPO}/raw/main/packs.json`),
          fetchTextOrNull(`https://huggingface.co/datasets/${HF_REPO}/raw/main/LICENSES.md`),
        ]);

    const remoteShaMap = parseShaMap(remoteShaText);
    const changedLeaf = [];
    const deletedLeaf = [];
    for (const [rel, sha] of fileShaMap.entries()) {
      if (force || remoteShaMap.get(rel) !== sha) {
        changedLeaf.push(rel);
      }
    }
    for (const rel of remoteShaMap.keys()) {
      if (!fileShaMap.has(rel)) {
        deletedLeaf.push(rel);
      }
    }

    const metaChanged =
      force ||
      remoteShaText !== shaText ||
      remoteReadmeText !== readmeText ||
      remotePacksText !== localPacksText ||
      remoteLicensesText !== localLicensesText;

    if (!dryRun && !metaChanged && changedLeaf.length === 0 && deletedLeaf.length === 0) {
      console.log(`Hugging Face dataset ${HF_REPO} is already in exact parity (${totals.packs} packs, ${totals.files} files); skipping Parquet & upload.`);
      return;
    }

    fs.writeFileSync(path.join(stageDir, "catalog.json"), catText);
    fs.writeFileSync(path.join(stageDir, "SHA256SUMS.txt"), shaText);
    fs.writeFileSync(path.join(stageDir, "README.md"), readmeText);
    if (localLicenseText) fs.writeFileSync(path.join(stageDir, "LICENSE"), localLicenseText);
    if (localLicensesText) fs.writeFileSync(path.join(stageDir, "LICENSES.md"), localLicensesText);
    fs.writeFileSync(path.join(stageDir, "packs.json"), localPacksText);

    const deltaManifest = {
      repo_root: ROOT,
      stage_dir: stageDir,
      jsonl_dir: jsonlDir,
      repo_id: HF_REPO,
      gh_repo: GH_REPO,
      dry_run: dryRun,
      force,
      expected: { notes: totals.notes, xrefs: totals.xrefs, chains: totals.chains },
      changed_leaf: changedLeaf,
      deleted_leaf: deletedLeaf,
      meta_files: ["catalog.json", "SHA256SUMS.txt", "README.md", "packs.json", "LICENSE", "LICENSES.md"].filter((f) =>
        fs.existsSync(path.join(stageDir, f)),
      ),
    };
    const deltaPath = path.join(workDir, "delta.json");
    fs.writeFileSync(deltaPath, JSON.stringify(deltaManifest));

    const pyScript = `
import glob, hashlib, json, os, sys, time
import pyarrow as pa
import pyarrow.json as paj
import pyarrow.parquet as pq
from huggingface_hub import CommitOperationAdd, CommitOperationDelete, HfApi

cfg = json.load(open(sys.argv[1], encoding="utf-8"))
jsonl_dir = cfg["jsonl_dir"]
stage_dir = cfg["stage_dir"]
repo_root = cfg["repo_root"]
repo_id = cfg["repo_id"]
exp = cfg["expected"]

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

t0 = time.perf_counter()
parquet_local = {}
for name, schema in schemas.items():
    shards = [p for p in sorted(glob.glob(os.path.join(jsonl_dir, f"{name}.*.jsonl"))) if os.path.getsize(p) > 0]
    tables = [paj.read_json(p, parse_options=paj.ParseOptions(explicit_schema=schema)) for p in shards]
    tbl = pa.concat_tables(tables) if tables else pa.Table.from_pylist([], schema=schema)
    out_path = os.path.join(stage_dir, "data", f"{name}-00000-of-00001.parquet")
    pq.write_table(tbl, out_path, compression="zstd", compression_level=6)
    meta = pq.read_metadata(out_path)
    assert meta.num_rows == exp[name], f"{name}: expected {exp[name]}, got {meta.num_rows}"
    assert "quality" in pq.read_schema(out_path).names, f"{name}: missing quality column"
    h = hashlib.sha256()
    with open(out_path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    parquet_local[f"data/{name}-00000-of-00001.parquet"] = (out_path, h.hexdigest())
    print(f"  wrote {name}: {meta.num_rows} rows ({os.path.getsize(out_path) / (1024 * 1024):.2f} MiB)")

print(f"Built & verified Parquet in {(time.perf_counter() - t0):.2f}s (notes={exp['notes']}, xrefs={exp['xrefs']}, chains={exp['chains']})")

if cfg["dry_run"]:
    print("--dry-run complete; skipping upload to Hugging Face.")
    sys.exit(0)

api = HfApi()
remote_pq_sha = {}
if not cfg["force"]:
    try:
        for info in api.get_paths_info(repo_id=repo_id, paths=list(parquet_local.keys()), repo_type="dataset"):
            lfs = getattr(info, "lfs", None)
            if lfs and getattr(lfs, "sha256", None):
                remote_pq_sha[info.path] = lfs.sha256
    except Exception:
        pass

ops = []
pq_added = 0
for rel_path, (abs_path, sha) in parquet_local.items():
    if cfg["force"] or remote_pq_sha.get(rel_path) != sha:
        ops.append(CommitOperationAdd(path_in_repo=rel_path, path_or_fileobj=abs_path))
        pq_added += 1

for rel_path in cfg["changed_leaf"]:
    ops.append(CommitOperationAdd(path_in_repo=rel_path, path_or_fileobj=os.path.join(repo_root, rel_path)))
for rel_path in cfg["deleted_leaf"]:
    ops.append(CommitOperationDelete(path_in_repo=rel_path))
for fname in cfg["meta_files"]:
    ops.append(CommitOperationAdd(path_in_repo=fname, path_or_fileobj=os.path.join(stage_dir, fname)))

t_up = time.perf_counter()
print(f"Delta HF commit: {pq_added} parquet, {len(cfg['changed_leaf'])} added/updated .leaf, {len(cfg['deleted_leaf'])} deleted .leaf, {len(cfg['meta_files'])} metadata files...")
commit = api.create_commit(
    repo_id=repo_id,
    repo_type="dataset",
    operations=ops,
    commit_message=f"Sync Open .leaf Library from GitHub ({cfg['gh_repo']}: {exp['notes']} notes, {exp['xrefs']} xrefs, {exp['chains']} chains)",
)
print(f"HF synced in {(time.perf_counter() - t_up):.2f}s: {commit.commit_url}")
`;

    runPython(pyScript, [deltaPath]);
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(`sync-huggingface error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
