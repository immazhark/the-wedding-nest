# Startup font subsets — 7 December 2026

Audit finding: startup font bytes 178,916 against the 60,000 target. Home startup fonts were the full Fontsource latin faces (Fraunces normal 67,304, Fraunces italic 81,520, Instrument Sans 30,092).

Change: `src/assets/fonts/*.subset.woff2` hold the same variable fonts reduced to the characters the site uses (ASCII, NBSP, section/copyright/middle dot, e-acute, dashes, quotes, ellipsis, angle quotes, rupee, arrows) with OpenType features kern/liga/clig/calt/ccmp/locl/mark/mkmk/tnum/lnum/onum/pnum/case, and Fraunces limited to weight 300-700 (no weight outside that range is used). Glyph shapes and opsz/wght axes are unchanged. `global.css` now declares only the latin faces itself (the Fontsource latin-ext and Vietnamese faces are no longer imported: this English-language site uses no such glyph, and removing them saves about 1.8 KB of startup CSS, needed to stay under the 60,000-byte CSS budget). The full latin faces come first and the subsets after, so a glyph missing from a subset still falls back to the full face (correct rendering, larger download). Characters outside Latin (for example Vietnamese or Polish letters) would now use the system serif/sans fallback.

Measured (local static build, Chromium 390 px, home): 21,764 + 42,892 + 51,424 = 116,080 bytes, down from 178,916 (-35%); no full face requested. **Still above 60,000.** Reaching it needs a typographic decision (drop startup italic, or fewer opsz steps), which is not made here.

Regenerate (fonttools + brotli): `fonttools varLib.instancer <fraunces file> wght=300:700`, then `pyftsubset <file> --unicodes=<set above> --flavor=woff2 --layout-features=kern,liga,clig,calt,ccmp,locl,mark,mkmk,tnum,lnum,onum,pnum,case`; Instrument Sans needs only the subset step.

`tests/e2e/font-source-evidence.spec.ts` now compares served bytes with the committed subsets.

## Optical-size pin — 7 December 2026 (owner approved typography change)

Owner approved narrowing the optical-size range. Both Fraunces subsets are now instanced with `fonttools varLib.instancer <subset> opsz=72` (weight axis kept). Startup fonts: 21,764 + 28,736 + 23,632 = 74,132 bytes (was 116,080 bytes). Target 60,000 is still unmet; the remaining gap is the italic face (28,736 bytes), so the next lever is removing italic from the startup path, which would change visible type. Small Fraunces text now renders at opsz 72 instead of auto-scaling; check the staging preview for display and small-size headings. Full Fontsource faces remain the glyph fallback and still carry opsz.

## Accent-italic subset — 8 December 2026 (owner: keep the italic, reduce bytes)

The saffron italic closing word of each headline ("between.", "begins here.", "wandered off.", "celebration.") is part of the Grand Entrance identity; removing the italic face would make browsers synthesise a slant. Instead `src/assets/fonts/fraunces-accent-italic.woff2` (6,108 bytes) holds only the glyphs those words need (space, `.`, `a b c d e f g h i l n o r s t w`), cut from the existing italic subset, so glyph shapes are identical. It is declared after the broad italic subset with a narrow `unicode-range`; the broad subset still serves any other italic text.

Measured (local build, Chromium desktop, networkidle, actual font requests, home): 21,764 + 23,632 + 6,108 = **51,504 bytes** (was 74,132; target 60,000 met). The broad italic subset (28,736) is not requested on home or the planner. Catering still requests both italic files (menu taglines use other letters), 80,240 bytes in total, 6,108 more than before; its italic text is the menu cards, not the hero. Changing hero or footer italic wording to use other letters loads the broad subset again: update the accent glyph set and `unicode-range` together.

## Capital e-acute — 28 December 2026

The body subset had "é" but not "É". The decor button is set in capitals ("EXPLORE DÉCOR"), so that page also fetched the full 30 kB face for one letter. U+00C9 is now in the body subset. When text with an accent is set in capitals, the subset needs the capital letter too.
