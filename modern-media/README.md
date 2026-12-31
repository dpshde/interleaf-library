# Modern Media Studies (`.leaf`)

Theological studies of modern films, series, albums, games, and books anchored to Scripture, Greek/Hebrew Strong's lexicons, and historic church commentary via the [Interleaf Public Library MCP](https://interleaf.bible/docs/automate/library-api).

> **Scope & Provenance:** Files in `modern-media/` live alongside [`showcase/`](../showcase/README.md) outside `leaf/` and `packs.json` so the 54 open-licensed historical packs, edge catalog, and Hugging Face dataset remain purely historical/reference works. AI-assisted studies are explicitly stamped `by ai:<model>` (remaining `proposed` under Interleaf's blame rules until human-verified).

## Catalog

| Work | Medium / Year | Core Theme | File | Open Live in Interleaf |
| --- | --- | --- | --- | --- |
| **KPop Demon Hunters** | Film (2025) | Kintsugi, hidden shame vs. luminous scars (`G5179` *týpos*), perfectionism vs. clay vessels, amnesia vs. restored memory | [`kpop-demon-hunters.leaf`](./kpop-demon-hunters.leaf) | [Open Psalm 32:3](https://interleaf.bible/?follow=https%3A%2F%2Fraw.githubusercontent.com%2Fdpshde%2Finterleaf-library%2Fmain%2Fmodern-media%2Fkpop-demon-hunters.leaf&ref=PSA.32.3) |

## Generating New Studies

Created with the repeatable [`interleaf-media-study`](https://github.com/dpshde/interleaf/blob/main/skills/interleaf-media-study/SKILL.md) skill:
1. Decompose the work into 3–5 narrative/theological movements (including points of friction with orthodoxy).
2. Ground every movement via the zero-auth `interleaf-library` MCP (`interlinear_passage`, `lexicon_lookup`, `library_passage`, `library_query`).
3. Validate with `leaf_validate` (`0` errors, `0` warnings) and `interleaf fmt` before filing here.
