# Startup font subsets — 7 December 2026

Audit finding: startup font bytes 178,916 against the 60,000 target. Home startup fonts were the full Fontsource latin faces (Fraunces normal 67,304, Fraunces italic 81,520, Instrument Sans 30,092).

Change: `src/assets/fonts/*.subset.woff2` hold the same variable fonts reduced to the characters the site uses (ASCII, NBSP, section/copyright/middle dot, e-acute, dashes, quotes, ellipsis, angle quotes, rupee, arrows) with OpenType features kern/liga/clig/calt/ccmp/locl/mark/mkmk/tnum/lnum/onum/pnum/case, and Fraunces limited to weight 300-700 (no weight outside that range is used). Glyph shapes and opsz/wght axes are unchanged. They are declared after the full faces in `global.css`, so a glyph missing from a subset falls back to the full Fontsource face (correct rendering, larger download).

Measured (local static build, Chromium 390 px, home): 21,764 + 42,892 + 51,424 = 116,080 bytes, down from 178,916 (-35%); no full face requested. **Still above 60,000.** Reaching it needs a typographic decision (drop startup italic, or fewer opsz steps), which is not made here.

Regenerate (fonttools + brotli): `fonttools varLib.instancer <fraunces file> wght=300:700`, then `pyftsubset <file> --unicodes=<set above> --flavor=woff2 --layout-features=kern,liga,clig,calt,ccmp,locl,mark,mkmk,tnum,lnum,onum,pnum,case`; Instrument Sans needs only the subset step.
