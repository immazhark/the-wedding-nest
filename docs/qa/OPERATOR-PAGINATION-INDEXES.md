# Operator pagination index seeks — 29 November 2026

The previous optional-filter OR predicates prevented index seeks for cursor and status-filtered listing. Local Python SQLite experiment: 20,000 entirely synthetic rows, four equal-timestamp rows per minute, booked status on every 500th row, 51-row limit, cursor at row 8,000. Existing enquiry table and created-at index replicated from migration 0001; no real database or personal records accessed.

The original query returned exactly the same ordered rows as the four candidate query shapes. Original plan before additive indexes scanned the created-at index and used a temporary B-tree for the last order term. After adding both candidate indexes, even giving the old query the new indexes, SQLite VM instruction counts (progress handler, every instruction) were:

| Query shape | Original | Candidate |
| --- | ---: | ---: |
| Unfiltered first page | 523 | 418 |
| Booked first page | 120254 | 373 |
| Unfiltered cursor | 120731 | 638 |
| Booked cursor | 200114 | 238 |

The candidate used the ordered composite index for the unfiltered first page and indexed SEARCH for the other three cases, without a temporary sort. These are deterministic synthetic query-work observations, not D1 latency or production billing measurements. The extra indexes trade additional index storage and write maintenance for bounded list navigation. Existing single-column index is intentionally retained to avoid an unrelated destructive schema change.

Source migration 0006 is additive only; no migration applied to remote D1. Fixed SQL fragments with bound values preserve filtering, stable cursor ties, existing validation, response schema, authorization and privacy. Existing SQLite tests plus new EXPLAIN assertions and the isolated workerd D1 listing regression must pass hosted CI before integration. Any remote migration requires the applicable existing authorization and read-back. The query remains functionally compatible before the indexes are applied, but the measured improvement requires the indexes.
