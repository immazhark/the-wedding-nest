# CI action revision pinning — 29 November 2026

GitHub's [secure use reference](https://docs.github.com/en/actions/reference/security/secure-use) recommends full commit SHA pinning for immutable action references.

On 29 November, the successful exact-head PR #233 run 46289543107 logged these resolved action revisions. The official actions repositories' commits/v4 endpoints returned the same full SHAs when rechecked:

| Action | Commit |
| --- | --- |
| actions/checkout | `11d5960a326750d5838078e36cf38b85af677262` |
| actions/setup-node | `49933ea5288caeca8642d1e84afbd3f7d6820020` |
| actions/cache | `0057852bfaa89a56745cba8c7296529d2fc39830` |
| actions/upload-artifact | `ea165f8d65b6e75b540449e92b4886f43607fa02` |

Pin all 11 direct action references in CI to those same verified revisions. Reversing only the pin substitutions reproduces the original workflow byte for byte; no job, command, permission, input, artifact, environment or trigger changes. This is not an action version upgrade, nor a source review of the complete dependency graph. Hosted CI must still pass. Future upgrades require checking official upstream releases, security and runtime support, then testing a new reviewed pin. The hosted runner logs report Node 20 action-runtime deprecation; a compatible major-version upgrade is a separate verification task.

Scope is intentionally only the ordinary offline CI workflow. The separate deployed staging workflow runs on changes to its own file and can write fictional staging records; do not trigger it solely to pin an action without reconciling the applicable staging acceptance boundary. The Access and manual protected receipt workflows also retain their existing execution contracts. No remote workflow dispatch, external email, database mutation, secret change or repository security-setting change.

GitHub documents automatic free secret scanning on public repositories; actual repository alert visibility and repository-specific push protection remain unverified. Pinning does not replace secret scanning, dependency audit, or hosted security checks.
