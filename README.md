# Open `.leaf` Library

**54 open-licensed Bible commentaries, Church Fathers, study notes, topical & geographic indexes, theological classics, lectionaries, classic hymns & art, historic creeds & catechisms, and whole-Bible cross-reference graphs** in clean, validated plain-text [`.leaf`](https://github.com/dpshde/interleaf/blob/main/SPEC.md) format.

- **335,253** verse-anchored notes · **408,022** cross-references · **8,631** chains (creeds, topics, Gospel parallels & Daily Office lectionary) · **1,045** plain UTF-8 files (`256.7 MiB` raw) · **49/54** packs mechanically verified `clean`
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

See [`LICENSES.md`](./LICENSES.md) for full upstream attribution and terms. **46 packs** are Public Domain / CC0. Every pack carries a mechanically enforced `quality` marker (`Clean` / `Minor artifacts` / `OCR / Raw`) so readers know immediately whether to expect upstream formatting artifacts.

| Pack | Category | Quality | Files | Notes | Xrefs | Chains | Raw Size | License | Path |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| **Treasury of Scripture Knowledge** | Cross-refs | Clean | 66 | 0 | 341,488 | 0 | 4.2 MB | CC BY 4.0 | [`leaf/tsk/`](./leaf/tsk) |
| **Quoting Scripture** | Cross-refs | Clean | 1 | 0 | 1,376 | 0 | 0.04 MB | Public Domain | [`leaf/quotingpassages.leaf`](./leaf/quotingpassages.leaf) |
| **Tischendorf Notes** | Cross-refs | Clean | 1 | 118 | 0 | 0 | 0.01 MB | Public Domain | [`leaf/spurious.leaf`](./leaf/spurious.leaf) |
| **Westminster Confession** | Creeds | Clean | 1 | 1,850 | 1,268 | 442 | 0.99 MB | Public Domain | [`leaf/westminster_confession_of_faith.leaf`](./leaf/westminster_confession_of_faith.leaf) |
| **Heidelberg Catechism** | Creeds | Clean | 1 | 1,054 | 697 | 298 | 0.38 MB | Public Domain | [`leaf/heidelberg_catechism.leaf`](./leaf/heidelberg_catechism.leaf) |
| **Westminster Larger** | Creeds | Clean | 1 | 2,636 | 1,333 | 691 | 2.0 MB | Public Domain | [`leaf/westminster_larger_catechism.leaf`](./leaf/westminster_larger_catechism.leaf) |
| **1695 Baptist Catechism** | Creeds | Clean | 1 | 489 | 244 | 119 | 0.17 MB | Public Domain | [`leaf/1695_baptist_catechism.leaf`](./leaf/1695_baptist_catechism.leaf) |
| **Catechism & CCC Index** | Creeds | Clean | 1 | 5,262 | 0 | 0 | 1.3 MB | CC0 / Public Domain | [`leaf/catechism-refs.leaf`](./leaf/catechism-refs.leaf) |
| **Tyndale Open Study Notes** | Study Notes | Clean | 66 | 15,243 | 0 | 0 | 5.2 MB | CC BY-SA 4.0 | [`leaf/tyndale/`](./leaf/tyndale) |
| **Geneva Bible Notes (1599)** | Study Notes | Minor artifacts | 63 | 14,695 | 0 | 0 | 2.5 MB | Public Domain | [`leaf/geneva/`](./leaf/geneva) |
| **unfoldingWord Notes** | Study Notes | Clean | 66 | 111,206 | 0 | 0 | 43.1 MB | CC BY-SA 4.0 | [`leaf/unfoldingword/`](./leaf/unfoldingword) |
| **Wesley's Explanatory Notes** | Study Notes | Clean | 66 | 17,866 | 0 | 0 | 5.3 MB | Public Domain | [`leaf/john-wesley/`](./leaf/john-wesley) |
| **Classic Hymns by Verse** | Study Notes | Clean | 1 | 3,496 | 0 | 0 | 0.45 MB | CC0 / Public Domain | [`leaf/hymns.leaf`](./leaf/hymns.leaf) |
| **Spurgeon: Treasury of David** | Commentary | Clean | 1 | 7,093 | 0 | 0 | 11.4 MB | CC0 / Public Domain | [`leaf/treasury-of-david.leaf`](./leaf/treasury-of-david.leaf) |
| **Haydock Catholic Commentary** | Commentary | Minor artifacts | 77 | 22,700 | 0 | 0 | 9.5 MB | CC0 / Public Domain | [`leaf/haydock/`](./leaf/haydock) |
| **Barnes' NT Notes** | Commentary | Clean | 27 | 7,974 | 0 | 0 | 14.5 MB | CC0 / Public Domain | [`leaf/barnes-nt/`](./leaf/barnes-nt) |
| **Matthew Henry's Commentary** | Commentary | Clean | 66 | 4,257 | 0 | 0 | 33.1 MB | Public Domain | [`leaf/matthew-henry/`](./leaf/matthew-henry) |
| **Calvin's Commentaries** | Commentary | Clean | 48 | 13,460 | 0 | 0 | 34.3 MB | Public Domain | [`leaf/john-calvin/`](./leaf/john-calvin) |
| **Keil & Delitzsch (OT)** | Commentary | Minor artifacts | 39 | 6,566 | 0 | 0 | 22.4 MB | Public Domain | [`leaf/keil-delitzsch/`](./leaf/keil-delitzsch) |
| **Jamieson-Fausset-Brown** | Commentary | Minor artifacts | 66 | 18,457 | 0 | 0 | 10.4 MB | Public Domain | [`leaf/jamieson-fausset-brown/`](./leaf/jamieson-fausset-brown) |
| **Luther on Galatians** | Commentary | Clean | 1 | 229 | 0 | 0 | 0.44 MB | Public Domain | [`leaf/luther.leaf`](./leaf/luther.leaf) |
| **Early Church Fathers Citations** | Church Fathers | Clean | 76 | 27,100 | 0 | 0 | 8.1 MB | CC0 / Public Domain | [`leaf/ante-nicene-citations/`](./leaf/ante-nicene-citations) |
| **Aquinas: Catena Aurea** | Church Fathers | Clean | 4 | 11,978 | 0 | 0 | 5.9 MB | Public Domain | [`leaf/catena/`](./leaf/catena) |
| **Church Fathers Anthology** | Church Fathers | Minor artifacts | 10 | 4,499 | 0 | 0 | 3.3 MB | CC BY 4.0 | [`leaf/patristic/`](./leaf/patristic) |
| **Eusebian Canons (~325 AD)** | Cross-refs | Clean | 1 | 0 | 1,496 | 231 | 0.06 MB | Public Domain | [`leaf/eusebian-canons.leaf`](./leaf/eusebian-canons.leaf) |
| **OpenBible Topical Bible** | Cross-refs | Clean | 1 | 0 | 43,812 | 5,039 | 0.70 MB | CC BY 4.0 | [`leaf/openbible-topics.leaf`](./leaf/openbible-topics.leaf) |
| **Westminster Shorter** | Creeds | Clean | 1 | 447 | 211 | 111 | 0.14 MB | CC0 / Public Domain | [`leaf/westminster_shorter_catechism.leaf`](./leaf/westminster_shorter_catechism.leaf) |
| **1689 Baptist Confession** | Creeds | Clean | 1 | 975 | 481 | 299 | 0.62 MB | CC0 / Public Domain | [`leaf/london_baptist_1689.leaf`](./leaf/london_baptist_1689.leaf) |
| **Augsburg Confession (1530)** | Creeds | Clean | 1 | 94 | 62 | 9 | 0.07 MB | CC0 / Public Domain | [`leaf/augsburg_confession.leaf`](./leaf/augsburg_confession.leaf) |
| **Spurgeon's Catechism** | Creeds | Clean | 1 | 281 | 83 | 60 | 0.09 MB | CC0 / Public Domain | [`leaf/spurgeon_catechism.leaf`](./leaf/spurgeon_catechism.leaf) |
| **Orthodox Catechism (1680)** | Creeds | Clean | 1 | 967 | 612 | 256 | 0.49 MB | CC0 / Public Domain | [`leaf/orthodox_catechism_1680.leaf`](./leaf/orthodox_catechism_1680.leaf) |
| **New Hampshire Confession** | Creeds | Clean | 1 | 467 | 378 | 86 | 0.29 MB | CC0 / Public Domain | [`leaf/new_hampshire_confession.leaf`](./leaf/new_hampshire_confession.leaf) |
| **BCP Daily Office Lectionary** | Study Notes | Clean | 1 | 0 | 4,240 | 847 | 0.10 MB | Public Domain | [`leaf/bcp-daily-office.leaf`](./leaf/bcp-daily-office.leaf) |
| **OpenBible Places & Geography** | Study Notes | Clean | 61 | 5,616 | 0 | 0 | 0.64 MB | CC BY 4.0 | [`leaf/openbible-places/`](./leaf/openbible-places) |
| **Theographic Chronology** | Study Notes | Clean | 36 | 501 | 0 | 0 | 0.08 MB | CC BY-SA 4.0 | [`leaf/theographic/`](./leaf/theographic) |
| **Easton's Bible Dictionary** | Study Notes | Clean | 65 | 5,405 | 0 | 0 | 2.5 MB | CC BY-SA 4.0 | [`leaf/eastons-dictionary/`](./leaf/eastons-dictionary) |
| **Gustave Dore Engravings (1866)** | Study Notes | Clean | 1 | 243 | 0 | 0 | 0.05 MB | CC0 / Public Domain | [`leaf/art-dore.leaf`](./leaf/art-dore.leaf) |
| **Rashi on the Torah** | Commentary | Clean | 5 | 3,876 | 0 | 0 | 2.9 MB | Public Domain | [`leaf/rashi-torah/`](./leaf/rashi-torah) |
| **Ryle on Matthew** | Commentary | Clean | 1 | 93 | 0 | 0 | 0.58 MB | Public Domain | [`leaf/ryle-matthew.leaf`](./leaf/ryle-matthew.leaf) |
| **Augustine on John & 1 John** | Church Fathers | Clean | 2 | 135 | 0 | 0 | 2.3 MB | Public Domain | [`leaf/augustine-john/`](./leaf/augustine-john) |
| **Augustine on the Psalms** | Church Fathers | Clean | 1 | 1,994 | 0 | 0 | 3.9 MB | Public Domain | [`leaf/augustine-psalms.leaf`](./leaf/augustine-psalms.leaf) |
| **Chrysostom: NT Homilies** | Church Fathers | Clean | 17 | 483 | 0 | 0 | 11.4 MB | Public Domain | [`leaf/chrysostom-homilies/`](./leaf/chrysostom-homilies) |
| **Calvin: Institutes (Index)** | Study Notes | Clean | 53 | 955 | 2,620 | 0 | 2.6 MB | Public Domain | [`leaf/calvin-institutes/`](./leaf/calvin-institutes) |
| **Augustine: Confessions & Letters** | Church Fathers | Clean | 1 | 760 | 2,850 | 3 | 1.4 MB | Public Domain | [`leaf/augustine-confessions.leaf`](./leaf/augustine-confessions.leaf) |
| **Athanasius: On the Incarnation** | Church Fathers | Clean | 1 | 30 | 84 | 8 | 0.05 MB | Public Domain | [`leaf/athanasius-incarnation.leaf`](./leaf/athanasius-incarnation.leaf) |
| **Bunyan: Pilgrim's Progress** | Study Notes | Clean | 1 | 270 | 759 | 2 | 0.21 MB | Public Domain | [`leaf/bunyan-pilgrims-progress.leaf`](./leaf/bunyan-pilgrims-progress.leaf) |
| **Edwards: Religious Affections** | Study Notes | Clean | 1 | 223 | 1,690 | 5 | 0.53 MB | Public Domain | [`leaf/edwards-religious-affections.leaf`](./leaf/edwards-religious-affections.leaf) |
| **Luther: Bondage of the Will** | Study Notes | Clean | 1 | 248 | 491 | 10 | 0.23 MB | Public Domain | [`leaf/luther-bondage-of-the-will.leaf`](./leaf/luther-bondage-of-the-will.leaf) |
| **Owen: Mortification of Sin** | Study Notes | Clean | 1 | 108 | 392 | 14 | 0.15 MB | Public Domain | [`leaf/owen-mortification-of-sin.leaf`](./leaf/owen-mortification-of-sin.leaf) |
| **Belgic Confession** | Creeds | Clean | 1 | 747 | 579 | 34 | 0.62 MB | Public Domain | [`leaf/belgic_confession.leaf`](./leaf/belgic_confession.leaf) |
| **Canons of Dort** | Creeds | Clean | 1 | 20 | 8 | 7 | 0.01 MB | CC0 / Public Domain | [`leaf/canons_of_dort.leaf`](./leaf/canons_of_dort.leaf) |
| **Rashi: Prophets & Writings** | Commentary | Clean | 34 | 10,810 | 0 | 0 | 4.3 MB | CC0 / Public Domain | [`leaf/rashi-prophets-writings/`](./leaf/rashi-prophets-writings) |
| **Thirty-Nine Articles** | Creeds | Clean | 1 | 1,181 | 694 | 38 | 0.66 MB | CC0 / Public Domain | [`leaf/thirty_nine_articles.leaf`](./leaf/thirty_nine_articles.leaf) |
| **Ecumenical Creeds** | Creeds | Clean | 1 | 96 | 74 | 22 | 0.04 MB | CC0 / Public Domain | [`leaf/ecumenical_creeds.leaf`](./leaf/ecumenical_creeds.leaf) |

---

## Merged Showcase: Romans Across 1,800 Years

See [`showcase/`](./showcase/README.md) for two pre-merged multi-author `.leaf` files combining 8 packs above (Early Church Fathers, Ante-Nicene Citations, Aquinas, Calvin, 1599 Geneva Bible, Matthew Henry, Wesley, Haydock, JFB, and TSK) into a single queryable UTF-8 file:

- **Romans 8 slice (`557 KiB`, `1,447` artifacts, `67` historic voices):** [`showcase/romans-8-across-1800-years.leaf`](./showcase/romans-8-across-1800-years.leaf) · [Open live in Interleaf](https://interleaf.bible/?follow=https%3A%2F%2Fraw.githubusercontent.com%2Fdpshde%2Finterleaf-library%2Fmain%2Fshowcase%2Fromans-8-across-1800-years.leaf&ref=ROM.8.1)
- **Full Book of Romans (`4.34 MiB`, `12,186` artifacts, `105` source attributions):** [`showcase/romans-across-1800-years.leaf`](./showcase/romans-across-1800-years.leaf) · [Open live in Interleaf](https://interleaf.bible/?follow=https%3A%2F%2Fraw.githubusercontent.com%2Fdpshde%2Finterleaf-library%2Fmain%2Fshowcase%2Fromans-across-1800-years.leaf&ref=ROM.8.1)

## Modern Media Studies

See [`modern-media/`](./modern-media/README.md) for AI-assisted `.leaf` theological studies of modern films, series, albums, and books grounded via the public Interleaf Library MCP (kept outside `leaf/` and `packs.json` with explicit `by ai:*` provenance):

- **KPop Demon Hunters (2025) — Kintsugi & Redeemed Scars:** [`modern-media/kpop-demon-hunters.leaf`](./modern-media/kpop-demon-hunters.leaf) · [Open live in Interleaf](https://interleaf.bible/?follow=https%3A%2F%2Fraw.githubusercontent.com%2Fdpshde%2Finterleaf-library%2Fmain%2Fmodern-media%2Fkpop-demon-hunters.leaf&ref=PSA.32.3)

---

## Quickstart

### Live Zero-Auth HTTP & Interleaf QL API (No Download Needed)

Query all 54 packs, 31,086 BSB/KJV+Strong's verses, 13,282 Greek/Hebrew Strong's entries, and word-level interlinear alignments directly from the Cloudflare edge, or drop **`https://interleaf.bible/mcp/public`** into any MCP client (Claude, Cursor, ChatGPT) with zero login. Try queries live in the **[Interactive QL Workbench](https://interleaf.bible/ql)** · **[Open Library & QL API Docs](https://interleaf.bible/docs/automate/library-api)** · **[OpenAPI 3.1](https://interleaf.bible/openapi.json)**.

```bash
# Merged commentaries, Church Fathers, creeds & TSK for Romans 8:28 (JSON or ?format=leaf)
curl -sS "https://interleaf.bible/v1/library/passage/ROM.8.28?format=leaf&packs=john-calvin,tsk"

# Original-language Strong's verse search & joining 54 commentary packs with Greek G4151 (pneuma)
curl -sS --get --data-urlencode 'q=verses where ref in ROM.8 and strongs = G4151' \
  "https://interleaf.bible/v1/library/query"
curl -sS --get --data-urlencode 'q=notes where ref in ROM.8 and strongs = G4151 group by by' \
  "https://interleaf.bible/v1/library/query"

# Full Interleaf QL across all 54 packs (grouped by historic voice)
curl -sS --get --data-urlencode 'q=notes where ref in ROM.8 and text contains "adoption" group by by' \
  "https://interleaf.bible/v1/library/query"

# Whole-Bible typed cross-references (NT -> OT quotations) & topical chains
curl -sS --get --data-urlencode 'q=xrefs where NT -> OT and rel = quotes limit 50' \
  "https://interleaf.bible/v1/library/query"
curl -sS --get --data-urlencode 'q=chains where links in ISA.53 limit 25' \
  "https://interleaf.bible/v1/library/query"

# Greek/Hebrew Strong's lexicon & word-level BSB/KJV interlinear
curl -sS "https://interleaf.bible/v1/library/lexicon/G5485"
curl -sS "https://interleaf.bible/v1/library/interlinear/ROM.8.28"

# Merge your own inline `.leaf` notes with Calvin + Westminster in one POST
curl -sS -X POST "https://interleaf.bible/v1/library/query" -H "Content-Type: application/json" \
  -d '{"query":"notes where ref in ROM.8 and text contains \"adoption\" group by by","packs":["john-calvin","westminster_confession_of_faith"],"leaf":"v11n eng\nby human:reader\n@ROM.8.15\n  note: #adoption\n    My note.\n"}'
```

Every `.leaf` file is also readable in any text editor with zero software, or queryable offline in milliseconds with Interleaf's zero-dependency Rust core.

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
- **Shallow clone (all 1,045 `.leaf` files):** `git clone --depth 1 https://github.com/dpshde/interleaf-library.git`
- **GitHub Releases ([`v2026.12.2`](https://github.com/dpshde/interleaf-library/releases/tag/v2026.12.2)):**
  - `interleaf-library-all.tar.gz` — all 54 packs (per-book shards + single files)
  - `interleaf-library-public-domain.tar.gz` — 46 Public Domain / CC0 packs only
  - `interleaf-library-full-works.tar.gz` — 54 assembled single-file works (one `.leaf` per pack)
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
