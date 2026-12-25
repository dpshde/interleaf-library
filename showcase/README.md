# Romans Across 1,800 Years (Merged `.leaf` Showcase)

Eight open-licensed commentary packs from [`dpshde/interleaf-library`](https://github.com/dpshde/interleaf-library) merged deterministically via `interleaf-core` into single plain-text UTF-8 `.leaf` files—keeping per-author attribution (`by source:...`), century tags (`#c3`–`#c19`), and `v11n: eng` canonical anchors intact.

## Files

| File | Scope | Size | Artifacts | Open Live in Interleaf |
| --- | --- | ---: | ---: | --- |
| [`romans-8-across-1800-years.leaf`](./romans-8-across-1800-years.leaf) | Romans 8 (67 historic voices + TSK) | `557 KiB` | `1,447` (`616` notes, `831` xrefs) | [Open Romans 8:1](https://interleaf.bible/?follow=https%3A%2F%2Fraw.githubusercontent.com%2Fdpshde%2Finterleaf-library%2Fmain%2Fshowcase%2Fromans-8-across-1800-years.leaf&ref=ROM.8.1) |
| [`romans-across-1800-years.leaf`](./romans-across-1800-years.leaf) | Full Book of Romans (105 source attributions + TSK) | `4.34 MiB` | `12,186` (`4,550` notes, `7,636` xrefs) | [Open Romans 8:1](https://interleaf.bible/?follow=https%3A%2F%2Fraw.githubusercontent.com%2Fdpshde%2Finterleaf-library%2Fmain%2Fshowcase%2Fromans-across-1800-years.leaf&ref=ROM.8.1) |

Both files validate with `0` errors and `0` warnings under `interleaf check` and round-trip idempotently under `interleaf fmt`.

## Included Sources & Licenses

- **Early Church Fathers / Patristic Anthology** (Chrysostom, Augustine, Ambrosiaster, Origen, Aquinas, Haydock, etc.): CC BY 4.0 / CC0 1.0 / Public Domain
- **Ante-Nicene Fathers Citations** (c. 100–325 AD): Public Domain / CC0 1.0
- **John Calvin** (1540), **1599 Geneva Bible**, **Matthew Henry** (1706), **John Wesley** (1755), **Jamieson-Fausset-Brown** (1871): Public Domain
- **Treasury of Scripture Knowledge** (OpenBible.info cross-references): CC BY 4.0

See [`../LICENSES.md`](../LICENSES.md) for full upstream attributions and license texts.

## Example Offline Queries

```bash
interleaf query romans-8-across-1800-years.leaf \
  "notes where ref in ROM.8.1"

interleaf query romans-across-1800-years.leaf \
  "notes where ref in ROM.9 and by in (source:augustine-of-hippo, source:john-calvin, source:john-wesley)"

interleaf query romans-across-1800-years.leaf \
  "notes where ref in ROM.8 and tag = #c5"

interleaf query romans-across-1800-years.leaf \
  "xrefs where ROM -> ISA"
```
