# Open `.leaf` Library

**15 open-licensed Bible commentaries, Church Fathers, study notes, historic creeds, and typed cross-references** in clean, validated plain-text [`.leaf`](https://github.com/dpshde/interleaf/blob/main/SPEC.md) format.

- **201,689** verse-anchored notes · **4,918** typed cross-references · **1,550** doctrinal proof-text chains · **368** plain UTF-8 files (`131.9 MiB` raw, max `4.05 MiB` per file)
- **Validated against 85-book Paratext `v11n: eng` bounds:** `0` parse errors, `0` warnings, byte-for-byte formatter idempotent
- **Clean text, not 1990s SWORD plaintext:** native CCEL ThML XML extraction for Calvin, Luther, and Aquinas (*Catena Aurea*) with real Unicode Hebrew (`ברא`, `אלהים`) and Greek (`ἀπὸ τότε`), `0` leaked Scripture verse blocks, per-Father `[by source:<father>]` attribution, and `217,893+` canonical `[[BOOK.CH.V]]` wikilinks
- **Zero-dependency parsers ready in 6 languages:** Rust, Python, JS/TS/WASM, Swift, Android/Kotlin, and Go (`leaf` CLI)

```text
title "Catena Aurea (Thomas Aquinas) — Mark"
v11n eng
by source:catena

@MRK.1.1
  note: #catena-aurea #patristic [by source:bede]
    (in Marc., i, 1) The beginning of this Gospel should be compared with that of
    Matthew, in which it is said, "The book of the generation of Jesus Christ..."
  note: #catena-aurea #patristic [by source:hilary-of-poitiers]
    (de Trin., iii, 11) He has testified, that Christ was the Son of God, not in
    name only, but by His own proper nature.
```

---

## Included Packs

See [`LICENSES.md`](./LICENSES.md) for full upstream attribution and terms. Twelve packs are **Public Domain** (also bundled separately on the Releases page with zero share-alike terms).

| Pack | Category | Files | Notes | Xrefs | Chains | Raw Size | License | Path |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| **Calvin's Commentaries** | Commentary | 48 | 13,460 | 0 | 0 | 34.2 MB | Public Domain | [`leaf/john-calvin/`](./leaf/john-calvin) |
| **Keil & Delitzsch (OT)** | Commentary | 39 | 6,551 | 0 | 0 | 22.3 MB | Public Domain | [`leaf/keil-delitzsch/`](./leaf/keil-delitzsch) |
| **Jamieson-Fausset-Brown** | Commentary | 66 | 17,109 | 0 | 0 | 9.9 MB | Public Domain | [`leaf/jamieson-fausset-brown/`](./leaf/jamieson-fausset-brown) |
| **Luther on Galatians** | Commentary | 1 | 229 | 0 | 0 | 0.4 MB | Public Domain | [`leaf/luther.leaf`](./leaf/luther.leaf) |
| **Aquinas: Catena Aurea** | Church Fathers | 4 | 12,070 | 0 | 0 | 5.9 MB | Public Domain | [`leaf/catena/`](./leaf/catena) |
| **Church Fathers Anthology** | Church Fathers | 10 | 5,267 | 0 | 0 | 4.8 MB | CC BY 4.0 | [`leaf/patristic/`](./leaf/patristic) |
| **Geneva Bible Notes (1599)** | Study Notes | 63 | 14,695 | 0 | 0 | 2.5 MB | Public Domain | [`leaf/geneva/`](./leaf/geneva) |
| **Tyndale Open Study Notes** | Study Notes | 65 | 14,955 | 0 | 0 | 5.1 MB | CC BY-SA 4.0 | [`leaf/tyndale/`](./leaf/tyndale) |
| **unfoldingWord Notes** | Study Notes | 66 | 111,206 | 0 | 0 | 43.1 MB | CC BY-SA 4.0 | [`leaf/unfoldingword/`](./leaf/unfoldingword) |
| **Westminster Confession** | Creeds | 1 | 1,850 | 1,268 | 442 | 1.0 MB | Public Domain | [`leaf/westminster_confession_of_faith.leaf`](./leaf/westminster_confession_of_faith.leaf) |
| **Westminster Larger** | Creeds | 1 | 2,636 | 1,333 | 691 | 2.0 MB | Public Domain | [`leaf/westminster_larger_catechism.leaf`](./leaf/westminster_larger_catechism.leaf) |
| **Heidelberg Catechism** | Creeds | 1 | 1,054 | 697 | 298 | 0.4 MB | Public Domain | [`leaf/heidelberg_catechism.leaf`](./leaf/heidelberg_catechism.leaf) |
| **1695 Baptist Catechism** | Creeds | 1 | 489 | 244 | 119 | 0.2 MB | Public Domain | [`leaf/1695_baptist_catechism.leaf`](./leaf/1695_baptist_catechism.leaf) |
| **Quoting Scripture** | Cross-refs | 1 | 0 | 1,376 | 0 | 0.04 MB | Public Domain | [`leaf/quotingpassages.leaf`](./leaf/quotingpassages.leaf) |
| **Tischendorf Notes** | Cross-refs | 1 | 118 | 0 | 0 | 0.01 MB | Public Domain | [`leaf/spurious.leaf`](./leaf/spurious.leaf) |

---

## Quickstart

Every `.leaf` file is readable in any text editor with zero software, or queryable in milliseconds with Interleaf's zero-dependency Rust core.

### Python (`pip install interleaf-core`)

```python
from pathlib import Path
import interleaf_core as interleaf

doc = interleaf.parse(Path("leaf/john-calvin/ROM.leaf").read_text())
rom8 = [a for a in doc["artifacts"] if a["kind"] == "note" and interleaf.ref_in_scope(a["ref"], "ROM.8")]
print(rom8[0]["ref"], rom8[0]["text"][:140])
```

### JavaScript / TypeScript (`npm i interleaf`)

```ts
import fs from "node:fs";
import { loadInterleaf } from "interleaf";

const leaf = await loadInterleaf();
const doc = leaf.parse(fs.readFileSync("leaf/catena/MRK.leaf", "utf8"));
const bede = doc.artifacts.filter((a) => a.kind === "note" && a.blame.by === "source:bede");
console.log(bede.length, bede[0].ref);
```

### Rust (`cargo add interleaf-core`)

```rust
let src = std::fs::read_to_string("leaf/quotingpassages.leaf")?;
let doc = interleaf_core::parse_document(&src);
assert!(doc.diagnostics.is_empty());
println!("{} typed xrefs", doc.artifacts.len());
```

### CLI (`leaf`)

```bash
leaf query leaf/catena/ 'notes where ref in MRK.1 and by = source:jerome'
```

---

## Downloads & Mirrors

- **Shallow clone (all 368 `.leaf` files):** `git clone --depth 1 https://github.com/dpshde/interleaf-library.git`
- **GitHub Releases ([`v2026.12`](https://github.com/dpshde/interleaf-library/releases/tag/v2026.12)):**
  - `interleaf-library-v2026.12-all.tar.gz` — all 15 packs (per-book shards + single files)
  - `interleaf-library-v2026.12-public-domain.tar.gz` — 12 Public Domain packs only (`70,261` notes, `4,918` xrefs, `1,550` chains)
  - `interleaf-library-v2026.12-full-works.tar.gz` — 15 assembled single-file works (one `.leaf` per commentary)
  - `SHA256SUMS.txt` — checksums for all release tarballs
- **Hugging Face Datasets (Parquet + raw `.leaf`):** [`dpshade22/open-bible-commentaries`](https://huggingface.co/datasets/dpshade22/open-bible-commentaries) (`load_dataset("dpshade22/open-bible-commentaries", "notes")`)
- **Live edge mirror (Brotli-11 / Gzip-9):** `https://interleaf.bible/library/catalog.json`
- **Interactive web reader:** [interleaf.bible](https://interleaf.bible)

---

## Why `.leaf`?

- **Translation-independent coordinates:** Every anchor uses canonical USFM 3.0 `v11n: eng` references (`ROM.8.1-4`, `ISA.52.13-53.12`) validated against Paratext verse bounds across all 85 books without needing a Bible text loaded.
- **Explicit provenance:** Every file and artifact declares its origin (`by source:john-calvin`, `by source:bede`, `by human:dylan`, `by ai:...`), so historical commentaries, personal notes, and AI drafts merge cleanly without blurring authorship.
- **Built for interchange:** Open MIT specification ([`SPEC.md`](https://github.com/dpshde/interleaf/blob/main/SPEC.md)), language-agnostic conformance suite ([`vectors/v0.1.json`](https://github.com/dpshde/interleaf/blob/main/vectors/v0.1.json)), and zero-dependency SDKs for Rust, Python, JS/TS/WASM, Swift, Android, and Go in [`dpshde/interleaf`](https://github.com/dpshde/interleaf).
