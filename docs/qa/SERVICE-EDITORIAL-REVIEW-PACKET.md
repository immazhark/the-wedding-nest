# Service editorial review packet — 1 December 2026

Status: **implemented template copy, inspected synthetic compositions; owner publication approval remains pending.**
Original source inspected: main `47db9c711a04c75e28bc5a5f5e280af0ad46d2fd`. Reconciled main `59c90e71b51cb24414aa404d780c5a818c5a1147`: #296 breadcrumbs and #298 category-specific copy have merged. This packet does not publish any record or alter their source.

## Scope

Keep the existing individual draft records in [service-page-drafts.md](../service-page-drafts.md) and the existing media order in `src/lib/services/photos.ts`. Only catering is published. The following is proposed replacement **template copy**, plus category-specific composition directions for isolated fixture review, not a new content record. Do not introduce approval references, change routes, attach additional imagery or infer service coverage.

Before #298 the source template gave every gallery the heading “A closer look.” and the sentence “Photographs from our own events. Choose any photograph to see it larger.” The photography/film draft explicitly avoids authorship claims; its template must not imply that TWN took the photographs or owns their copyright. A neutral caption and gallery CTA are required even before owner review of the exact attribution. The existing four gallery variants are valuable and should be retained.

## Exact proposed template copy

All entries below are implemented as candidate template copy in #298, not approved for publication. The interaction instruction “Select a photograph to view it larger.” may follow each caption. Preserve the approved catering copy, menu order, film, dishes, and planner links exactly.

| Service slug | Gallery eyebrow | Gallery heading | Gallery caption | Details heading | Hero gallery CTA |
| --- | --- | --- | --- | --- | --- |
| `nikah-decoration-hyderabad` | Décor and florals | From the doorway to the stage | Backdrops, floral arrangements and seating details, shown in photographs. | Start with the space and occasion | Explore décor |
| `mehndi-artist-hyderabad` | Henna details | The patterns, up close | Henna motifs, forearm designs and a seating detail for the Mehndi evening. | Discuss the design and evening | Explore henna |
| `trousseau-packing-hyderabad` | Gift presentation | The details of each gift | Trays, wrapped baskets, suitcases and boxes finished with ribbons, tulle and flowers. | Decide what you want to present | Explore the details |
| `guest-hospitality-hyderabad` | At the table | A place for every guest | Banquet tables, individual place settings and hall layouts, shown from different perspectives. | Plan around your guests | Explore table settings |
| `wedding-photography-videography` | Wedding imagery | Portraits and ceremony details | A selection of wedding imagery, presented as visual reference. Photography and film arrangements can be discussed before booking. | Discuss coverage and privacy | Explore the imagery |

Do not add a photographer credit, claim TWN authorship, or embed the edited wedding films without verified attribution, rights and specific approval. The generic fallback for any future gallery should be neutral (“Photographs” / “Explore the photographs” / “Select a photograph to view it larger.”), not a portfolio ownership assertion. No generic fallback should assert a service is available.

## Composition review, using the existing mapped assets

| Category | Existing hero / tone / gallery | Proposed reading sequence for fixture review |
| --- | --- | --- |
| Décor | Full / dark / editorial; 8 gallery photos | Wide cream floral stage, doorway/stage and floral references, venue and occasion discussion, planner invitation. Maintain text contrast on the image, with no extra decorative arch. |
| Mehndi | Split / saffron / duo; 6 gallery photos | Hands gathering, paired detail photographs, discuss design and evening logistics, then planner. Keep hands and motifs legible at narrow widths. |
| Trousseau | Split / ivory / mosaic; 14 gallery photos and mapped finishing film | Overview trays, presentation details, what to present, then existing finishing film and planner. Do not increase startup media; verify the existing film policy. |
| Hospitality | Split / dark / justified rows; 7 gallery photos | Long banquet-table opening, settings at different scales, guest and venue discussion, then planner. Keep panoramic images informative at mobile width. |
| Photography | Split / dark / duo; 5 gallery photos | Hands-and-bokeh opening; doorway portrait, signing, hands, hall portrait and handshake in existing order; coverage/privacy discussion; planner. Neutral gallery wording; no film added. |

Counts are requested mappings in source, not proof of successful asset decode or current reuse permission. Review all manifest-selected images in rendered fixture output before accepting crops or descriptions. No new hero, animation library, component system or media asset is required.

## Implementation and acceptance contract

- Extend the shared static template with the smallest typed per-slug editorial metadata mapping. Use neutral fallback copy; keep the catering branch byte/visually equivalent where possible.
- Keep the existing Gallery/Frame primitives and native links, dialogs, keyboard focus, image loading policy, heading hierarchy and planner routing. Do not add JavaScript for copy or layout metadata.
- Test the five isolated editorial routes: exact gallery heading and CTA, neutral attribution, correct section IDs and destination, current publication count, and no public route generation for unapproved records. The photography regression must fail against the current generic ownership caption.
- Use the existing disposable editorial runner; never commit synthetic approval records or deploy its output. Capture mobile/desktop compositions, inspect all mapped images, verify 320–1440px geometry, keyboard/no-JS access, contrast, reduced motion and applicable budgets. Keep all repository gates, including the cross-browser suite.
- #298 merged as `8581144cea1eb329adecc6ebfc08ac717662d3c2` after CI 46662832224 and exact-head Cloudflare build `c536cd1c-2a33-4d0d-ad2f-379ee99b0e42`. All ten mobile/desktop synthetic compositions in artifact 15495396665 were inspected; public-page artifact 15496187365 matched the accepted #296 baseline on all 32 PNG files. Browser 437 passed and Workers-runtime 326 passed (47/124 configured skips). The five category headings, neutral attribution and gallery links are implemented in the shared template; catering and publication flags remain unchanged. These fixtures are not deployed service pages, media-rights evidence, or owner-approved copy. Local checkout DNS remains unavailable.

## Pending from owner — publication review (synthetic fixture review completed)

Confirm exact service availability and scope for each category, approve the full factual draft plus the template copy, and confirm whether the selected images may be reused on that service route. For photography, separately confirm TWN's role (photographer, coordinator, referral, or another arrangement), the photographer/rights holder where relevant, and the permitted attribution and film use. A private approval record is required for each publication; no public approval evidence should be copied into the repository.

Until these approvals and the separate release gates are recorded, all five links continue to use the existing planner fallback. No production, indexing, intake, notification, retention or spending decision changes.
