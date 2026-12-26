# Contributing to the Open `.leaf` Library

`dpshde/interleaf-library` is the **canonical upstream source** for Interleaf's Open `.leaf` Library. Every merge to `main` validates cleanly against Interleaf's Rust/WASM engine and feeds the pre-compressed edge catalog (`interleaf.bible/library/catalog.json`) and Hugging Face Parquet dataset.

## 1. Request a Work (or Upvote Existing Requests)

- Browse open requests ranked by community `+1` votes: [Most-requested works](https://github.com/dpshde/interleaf-library/issues?q=is%3Aissue+is%3Aopen+label%3Arequest+sort%3Areactions-%2B1-desc)
- Add a `+1` reaction to any request you want prioritized.
- Missing a public-domain commentary, patristic work, creed, or cross-reference graph? [Open a work request](https://github.com/dpshde/interleaf-library/issues/new?template=request-work.yml).

## 2. Submit a `.leaf` Edition

### Option A — Pull Request (fastest)

1. Place your validated `.leaf` file at `leaf/<id>.leaf` (single file) or `leaf/<id>/<BOOK>.leaf` (sharded by canonical 3-letter USFM book code such as `GEN.leaf`, `ROM.leaf`).
2. Add one entry to [`packs.json`](./packs.json):
   ```json
   {
     "id": "my-commentary",
     "category": "commentaries",
     "title": "Full Work Title",
     "shortTitle": "Short Title",
     "author": "Author Name",
     "by": "source:author-slug",
     "description": "One concise sentence describing scope and edition.",
     "license": "Public Domain",
     "licenseUrl": "https://creativecommons.org/publicdomain/mark/1.0/",
     "quality": "clean",
     "upstreamUrl": "https://example.org/source",
     "kind": "single",
     "path": "leaf/my-commentary.leaf"
   }
   ```
3. Add upstream attribution to [`LICENSES.md`](./LICENSES.md).
4. Optional local check (CI runs the exact same check on your PR):
   ```bash
   npm ci && npm run validate
   ```
   You do **not** need to hand-edit `catalog.json` or `SHA256SUMS.txt` — CI refreshes both automatically on merge to `main`.

### Option B — Submit via Issue

If you prefer not to open a Pull Request, [open a submission issue](https://github.com/dpshde/interleaf-library/issues/new?template=submit-leaf.yml) with a link to your `.leaf` file or repository.

## License & Quality Policy

- **Allowed licenses:** Public Domain, CC0 1.0, CC BY 4.0, and CC BY-SA 4.0 only. Do not submit copyrighted modern study Bibles, NC/ND licenses, or unverified scrapes.
- **Explicit provenance:** Every file must declare `v11n eng` and `by source:<slug>` (or `by human:<slug>` for original human-authored notes). AI-generated notes are not accepted as historical commentaries.
- **Zero-error formatting:** Every `.leaf` file must pass Interleaf's Rust/WASM parser with `0` errors, `0` warnings, and canonical `interleaf fmt` idempotency.
- **Honest quality marker (`quality` + `qualityNote`):** Every pack declares its text fidelity so readers know immediately whether to expect upstream artifacts:
  - `"clean"` — natively structured digital source (CCEL ThML XML, CC0/JSON/TSV, native `.leaf`). CI mechanically rejects `"clean"` if `U+FFFD`, raw XML/HTML tags, unescaped HTML entities, triple brackets, or glued speaker attributions appear.
  - `"minor-artifacts"` — legacy SWORD plaintext, mixed upstreams, cleaned HTML scrapes, or Tier 3 treatise inversions. Requires a concise `qualityNote` explaining what to expect.
  - `"raw-ocr"` — unproofed OCR scans or raw first-pass scrapes. Requires a concise `qualityNote`.
