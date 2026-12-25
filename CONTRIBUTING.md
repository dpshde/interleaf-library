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

## 3. Sharing Personal Notes Without Merging Here

Any public `.leaf` file hosted in your own GitHub repository or static host can be opened and followed immediately in Interleaf Web and iOS via Live Spaces:

```text
https://interleaf.bible/?follow=https://github.com/<user>/<repo>/blob/main/study.leaf
```

## License & Quality Policy

- **Allowed licenses:** Public Domain, CC0 1.0, CC BY 4.0, and CC BY-SA 4.0 only. Do not submit copyrighted modern study Bibles, NC/ND licenses, or unverified scrapes.
- **Explicit provenance:** Every file must declare `v11n eng` and `by source:<slug>` (or `by human:<slug>` for original human-authored notes). AI-generated notes are not accepted as historical commentaries.
- **Zero-error formatting:** Every `.leaf` file must pass Interleaf's Rust/WASM parser with `0` errors, `0` warnings, and canonical `interleaf fmt` idempotency.
