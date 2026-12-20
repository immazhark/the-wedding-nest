# Post-launch backlog (20 Dec 2026)

| # | Item | Source | Gate |
|---|---|---|---|
| 1 | Home LCP to ≤ 1.8 s: defer ScrollTrigger and the home module until after the LCP paint; reduce hero style recalculation | [performance-exception.md](performance-exception.md) | Engineering |
| 2 | Move the four remaining posters (`catering-pot-to-plate`, `film-landscape`, `film-portrait`, `trousseau-packing`; 28–86 kB JPG in `public/media/`) through `astro:assets` for AVIF/WebP, the same way #396 did for the kitchen poster | Discarded WIP `4edb417` (`docs/LOST-WIP-4edb417.md`). Its tests `catering-constrained-network` and `film-focus` already exist on `main` | Engineering |
| 3 | Compare catering menus line by line with the original brochures; apply spelling confirmations | [owner-feedback-matrix.md](owner-feedback-matrix.md) | Owner supplies files |
| 4 | Move the custom domains into `wrangler.jsonc` (`routes` with `custom_domain: true`) so routing lives in the repository | [runbooks.md](runbooks.md) | Owner approval |
| 5 | Phase B — indexing | [runbooks.md](runbooks.md#phase-b--indexing-prepared-not-enabled) | Owner approval |
| 6 | Phase C — automated intake (production D1, Turnstile, Access, migrations 0006/0007 rehearsal) | [runbooks.md](runbooks.md#phase-c--automated-enquiry-intake-no-go) | Owner gates M05/M06/M08/M10 |
| 7 | Physical-device and real screen-reader pass (VoiceOver iOS, TalkBack Android) | [accessibility.md](accessibility.md) | Engineering, with a device |
| 8 | Non-bridal makeup and Valima team photographs (none exist yet) | `docs/qa/OWNER-FEEDBACK-CLOSURE-10-DEC.md` | Owner supplies media |
