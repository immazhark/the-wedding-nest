# Website entity relationships — 29 November 2026

Phase 4 SEO source improvement from main `f1c5158`. Preserve the existing verified Organization record byte-for-byte and link it to stable WebSite and canonical WebPage identities using existing page metadata. Approved service records link back to the page describing them. Omit page-specific graph on the error document. No new factual claims, reviews, prices, offers, public routes or indexability changes.

Schema reference: https://schema.org/WebPage and https://schema.org/WebSite. The added relationships are machine-readable context, not a ranking or rich-result guarantee.

Local isolated Node/TypeScript helper reproduction (existing canonical URL behavior and a minimal service/identity fixture): before 0/6 because the graph helper did not exist; after 6/6, strict TypeScript compiled. Checks covered website/publisher IDs, canonical path normalization, page copy and language, service relationship, inline escaping and no invented fields. This is not a full repository build or external structured-data validator. Unit and full-page regressions added; existing exact Organization assertions retained. Full hosted verification and schema validation pending. No new dependency or deployment gate change.
