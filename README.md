# Open `.leaf` Library

**24 open-licensed Bible commentaries, Church Fathers, study notes, classic hymns, historic creeds & catechisms, and whole-Bible cross-reference graphs** in clean, validated plain-text [`.leaf`](https://github.com/dpshde/interleaf/blob/main/SPEC.md) format.

- **301,454** verse-anchored notes · **346,406** cross-references (including complete 66-book TSK / OpenBible.info graph covering `94.3%` of Bible verses) · **1,550** doctrinal proof-text chains · **749** plain UTF-8 files (`220.9 MiB` raw, max `11.41 MiB` per file)
- **Validated against 85-book Paratext `v11n: eng` bounds:** `0` parse errors, `0` warnings, byte-for-byte formatter idempotent — including **Deuterocanonical coverage** in Haydock (77 books, 11 DC books), Early Church Fathers Citations (76 books, 12 DC books), and Catechism & CCC Index (73 books, 9 DC books)
- **Clean text, not 1990s SWORD plaintext:** native CCEL ThML XML extraction for Matthew Henry, John Calvin, John Wesley, Luther, and Aquinas (*Catena Aurea*) plus structured CC0/PD works from [`andcross-studio/open-library`](https://github.com/andcross-studio/open-library) with real Unicode Hebrew (`ברא`, `אלהים`) and Greek (`ἀπὸ τότε`), `0` leaked Scripture verse blocks, per-Father `[by source:<father>]` attribution across 59+ Church Fathers, and `315,000+` canonical `[[BOOK.CH.V]]` wikilinks
- **Zero-dependency parsers ready in 6 languages:** Rust, Python, JS/TS/WASM, Swift, Android/Kotlin, and Go (`leaf` CLI)

```text
title "Treasury of Scripture Knowledge (OpenBible.info) — Romans"
v11n eng
by source:tsk

@ROM.1.2
  xref -> LUK.1.70, LUK.24.26-27, ACT.10.43, ACT.26.6, ROM.3.2, ROM.3.21, ROM.16.26, TIT.1.2

@ROM.1.6
  xref -> ROM.8.28-30, ROM.9.24, 1CO.1.9, GAL.1.6, EPH.1.11, COL.1.6, COL.1.21, 1TH.2.12
```

---

## Included Packs

See [`LICENSES.md`](./LICENSES.md) for full upstream attribution and terms. Twenty packs are **Public Domain / CC0** (bundled separately on the Releases page with zero share-alike terms).

| Pack | Category | Files | Notes | Xrefs | Chains | Raw Size | License | Path |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| **Treasury of Scripture Knowledge** | Cross-refs | 66 | 0 | 341,488 | 0 | 4.1 MB | CC BY 4.0 | [`leaf/tsk/`](./leaf/tsk) |
| **Quoting Scripture** | Cross-refs | 1 | 0 | 1,376 | 0 | 0.04 MB | Public Domain | [`leaf/quotingpassages.leaf`](./leaf/quotingpassages.leaf) |
| **Tischendorf Notes** | Cross-refs | 1 | 118 | 0 | 0 | 0.01 MB | Public Domain | [`leaf/spurious.leaf`](./leaf/spurious.leaf) |
| **Spurgeon: Treasury of David** | Commentary | 1 | 7,093 | 0 | 0 | 11.4 MB | Public Domain / CC0 | [`leaf/treasury-of-david.leaf`](./leaf/treasury-of-david.leaf) |
| **Haydock Catholic Commentary (77 books)** | Commentary | 77 | 22,557 | 0 | 0 | 9.2 MB | Public Domain / CC0 | [`leaf/haydock/`](./leaf/haydock) |
| **Barnes' NT Notes** | Commentary | 27 | 7,974 | 0 | 0 | 14.5 MB | Public Domain / CC0 | [`leaf/barnes-nt/`](./leaf/barnes-nt) |
| **Matthew Henry's Commentary** | Commentary | 66 | 4,257 | 0 | 0 | 33.1 MB | Public Domain | [`leaf/matthew-henry/`](./leaf/matthew-henry) |
| **Calvin's Commentaries** | Commentary | 48 | 13,460 | 0 | 0 | 34.2 MB | Public Domain | [`leaf/john-calvin/`](./leaf/john-calvin) |
| **Keil & Delitzsch (OT)** | Commentary | 39 | 6,551 | 0 | 0 | 22.3 MB | Public Domain | [`leaf/keil-delitzsch/`](./leaf/keil-delitzsch) |
| **Jamieson-Fausset-Brown** | Commentary | 66 | 17,109 | 0 | 0 | 9.9 MB | Public Domain | [`leaf/jamieson-fausset-brown/`](./leaf/jamieson-fausset-brown) |
| **Luther on Galatians** | Commentary | 1 | 229 | 0 | 0 | 0.4 MB | Public Domain | [`leaf/luther.leaf`](./leaf/luther.leaf) |
| **Wesley's Explanatory Notes** | Study Notes | 66 | 17,866 | 0 | 0 | 5.3 MB | Public Domain | [`leaf/john-wesley/`](./leaf/john-wesley) |
| **Classic Hymns by Verse** | Study Notes | 1 | 3,496 | 0 | 0 | 0.45 MB | CC0 / Public Domain | [`leaf/hymns.leaf`](./leaf/hymns.leaf) |
| **Geneva Bible Notes (1599)** | Study Notes | 63 | 14,695 | 0 | 0 | 2.5 MB | Public Domain | [`leaf/geneva/`](./leaf/geneva) |
| **Tyndale Open Study Notes** | Study Notes | 65 | 14,955 | 0 | 0 | 5.1 MB | CC BY-SA 4.0 | [`leaf/tyndale/`](./leaf/tyndale) |
| **unfoldingWord Notes** | Study Notes | 66 | 111,206 | 0 | 0 | 43.1 MB | CC BY-SA 4.0 | [`leaf/unfoldingword/`](./leaf/unfoldingword) |
| **Early Church Fathers Citations (59 Fathers)** | Church Fathers | 76 | 27,100 | 0 | 0 | 8.1 MB | Public Domain / CC0 | [`leaf/ante-nicene-citations/`](./leaf/ante-nicene-citations) |
| **Aquinas: Catena Aurea** | Church Fathers | 4 | 12,070 | 0 | 0 | 5.9 MB | Public Domain | [`leaf/catena/`](./leaf/catena) |
| **Church Fathers Anthology** | Church Fathers | 10 | 5,267 | 0 | 0 | 4.8 MB | CC BY 4.0 | [`leaf/patristic/`](./leaf/patristic) |
| **Westminster Confession** | Creeds | 1 | 1,850 | 1,268 | 442 | 1.0 MB | Public Domain | [`leaf/westminster_confession_of_faith.leaf`](./leaf/westminster_confession_of_faith.leaf) |
| **Westminster Larger** | Creeds | 1 | 2,636 | 1,333 | 691 | 2.0 MB | Public Domain | [`leaf/westminster_larger_catechism.leaf`](./leaf/westminster_larger_catechism.leaf) |
| **Heidelberg Catechism** | Creeds | 1 | 1,054 | 697 | 298 | 0.4 MB | Public Domain | [`leaf/heidelberg_catechism.leaf`](./leaf/heidelberg_catechism.leaf) |
| **1695 Baptist Catechism** | Creeds | 1 | 489 | 244 | 119 | 0.2 MB | Public Domain | [`leaf/1695_baptist_catechism.leaf`](./leaf/1695_baptist_catechism.leaf) |
| **Catechism & CCC Index** | Creeds | 1 | 9,422 | 0 | 0 | 2.7 MB | CC0 / Public Domain | [`leaf/catechism-refs.leaf`](./leaf/catechism-refs.leaf) |

---

## Merged Showcase: Romans Across 1,800 Years

See [`showcase/`](./showcase/README.md) for two pre-merged multi-author `.leaf` files combining 8 packs above (Early Church Fathers, Ante-Nicene Citations, Aquinas, Calvin, 1599 Geneva Bible, Matthew Henry, Wesley, Haydock, JFB, and TSK) into a single queryable UTF-8 file:

- **Romans 8 slice (`557 KiB`, `1,447` artifacts, `67` historic voices):** [`showcase/romans-8-across-1800-years.leaf`](./showcase/romans-8-across-1800-years.leaf) · [Open live in Interleaf](https://interleaf.bible/?follow=https%3A%2F%2Fraw.githubusercontent.com%2Fdpshde%2Finterleaf-library%2Fmain%2Fshowcase%2Fromans-8-across-1800-years.leaf&ref=ROM.8.1)
- **Full Book of Romans (`4.34 MiB`, `12,186` artifacts, `105` source attributions):** [`showcase/romans-across-1800-years.leaf`](./showcase/romans-across-1800-years.leaf) · [Open live in Interleaf](https://interleaf.bible/?follow=https%3A%2F%2Fraw.githubusercontent.com%2Fdpshde%2Finterleaf-library%2Fmain%2Fshowcase%2Fromans-across-1800-years.leaf&ref=ROM.8.1)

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
const doc = leaf.parse(fs.readFileSync("leaf/tsk/ROM.leaf", "utf8"));
const rom828 = doc.artifacts.filter((a) => a.kind === "xref" && a.from === "ROM.8.28");
console.log(rom828.length, rom828.slice(0, 5).map((x) => x.to));
```

### Rust (`cargo add interleaf-core`)

```rust
let src = std::fs::read_to_string("leaf/tsk/ROM.leaf")?;
let doc = interleaf_core::parse_document(&src);
assert!(doc.diagnostics.is_empty());
println!("{} cross-references in Romans", doc.artifacts.len());
```

### CLI (`leaf`)

```bash
leaf query leaf/ante-nicene-citations/ 'notes where ref in JHN.1 and by = source:irenaeus'
```

---

## Downloads & Mirrors

- **Canonical source:** This repository (`packs.json` + `leaf/`) is the upstream source of truth for Interleaf's Open `.leaf` Library. Pre-compressed edge mirrors (`https://interleaf.bible/library/catalog.json`, Brotli-11 + precomputed Graph Atlases) and Hugging Face Parquet tables are built from here.
- **Shallow clone (all 749 `.leaf` files):** `git clone --depth 1 https://github.com/dpshde/interleaf-library.git`
- **GitHub Releases ([`v2026.12.2`](https://github.com/dpshde/interleaf-library/releases/tag/v2026.12.2)):**
  - `interleaf-library-v2026.12.2-all.tar.gz` — all 24 packs (per-book shards + single files)
  - `interleaf-library-v2026.12.2-public-domain.tar.gz` — 20 Public Domain / CC0 packs only (`170,026` notes, `4,918` xrefs, `1,550` chains)
  - `interleaf-library-v2026.12.2-full-works.tar.gz` — 24 assembled single-file works (one `.leaf` per pack)
  - `SHA256SUMS.txt` — checksums for all release tarballs
- **Hugging Face Datasets (Parquet + raw `.leaf`):** [`dpshade22/open-bible-commentaries`](https://huggingface.co/datasets/dpshade22/open-bible-commentaries) (`load_dataset("dpshade22/open-bible-commentaries", "notes")`)
- **Live edge cache (Brotli-11 / Gzip-9):** `https://interleaf.bible/library/catalog.json`
- **Interactive web reader:** [interleaf.bible](https://interleaf.bible)
- **Citation:** See [`CITATION.cff`](./CITATION.cff)

---

## Request or Contribute

- **Upvote or request a work:** Browse [open work requests sorted by `+1` reactions](https://github.com/dpshde/interleaf-library/issues?q=is%3Aissue+is%3Aopen+label%3Arequest+sort%3Areactions-%2B1-desc) or [request an open-licensed work](https://github.com/dpshde/interleaf-library/issues/new?template=request-work.yml).
- **Submit a `.leaf` edition:** Drop your validated file under `leaf/`, add one entry to [`packs.json`](./packs.json), and open a Pull Request (see [`CONTRIBUTING.md`](./CONTRIBUTING.md)) — or [submit via issue](https://github.com/dpshde/interleaf-library/issues/new?template=submit-leaf.yml).

---

## Why `.leaf`?

- **Translation-independent coordinates:** Every anchor uses canonical USFM 3.0 `v11n: eng` references (`ROM.8.1-4`, `ISA.52.13-53.12`, `TOB.4.7`) validated against Paratext verse bounds across all 85 books without needing a Bible text loaded.
- **Explicit provenance:** Every file and artifact declares its origin (`by source:charles-spurgeon`, `by source:george-leo-haydock`, `by source:irenaeus`, `by source:matthew-henry`, `by source:tsk`, `by human:dylan`, `by ai:...`), so historical commentaries, personal notes, and AI drafts merge cleanly without blurring authorship.
- **Built for interchange:** Open MIT specification ([`SPEC.md`](https://github.com/dpshde/interleaf/blob/main/SPEC.md)), language-agnostic conformance suite ([`vectors/v0.1.json`](https://github.com/dpshde/interleaf/blob/main/vectors/v0.1.json)), and zero-dependency SDKs for Rust, Python, JS/TS/WASM, Swift, Android, and Go in [`dpshde/interleaf`](https://github.com/dpshde/interleaf).
