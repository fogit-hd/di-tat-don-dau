# Approved host stage runtime implementation plan

**Goal:** Apply the approved host canvas v3 paintings, road placement, wind reveal and field framing to the quiz race scene.
**Spec:** `docs/duck-race/phaser/APPROVALS.md`, final 2026-12-01 entry; `design-preview/duck-race-host-v1/review.mjs` v3.10.
**Architecture:** Keep the existing scene, native actors and score motion. Isolate the visual sweep in a scene-owned helper, masking one incoming panorama container with a screen-space Graphics polygon. Host framing uses rendered world positions and fixed margins without changing scale.
**Constraints:** Phaser 4.2.1; no dependencies, React/backend/shared/FX/reference changes, asset regeneration, staging or commits. Existing unrelated edits are preserved.

- [x] Load all five host paintings and manifest; preserve panorama tiling and stage indexing.
- [x] Implement bounded mist/wind/leaf pools, 2600ms cosine front, 3900ms cleanup, instant reduced-motion cancellation and dataset state. Use v4 external mask; Canvas uses its retained GeometryMask.
- [x] Place the upper ground anchor below the manifest edge by the native body extent plus a safety margin; retain continuous depth and integer body scale.
- [x] Frame the host field when it fits at current zoom; retain base leader camera for overflow and player views.
- [x] Check road clearance numerically across sizes/scales, sweep boundaries and camera fit/overflow. Run frontend build/lint and root tests; inspect final diff for forbidden changes.

Review focus: reduced-motion toggles during a sweep; joining a later stage; resizing mid-sweep; 50 racers and interrupted score motion; field overflow; all native race poses. Browser visual review must be reported separately from numerical checks.

## Verification ledger

- Geometry tests: `node --test --test-isolation=none scripts/duck-host-stage.test.mjs`, 3 passed. The default Node test runner also encounters sandbox spawn EPERM, so the in-process runner is used.
- Exact requested frontend build: TypeScript passes; Vite config loading fails with spawn EPERM. `npm run build -w frontend -- --configLoader native` passes (891 transformed modules, chunk-size warning).
- Exact frontend lint: exit 0, 18 warnings in unrelated React files, no warnings in the changed runtime files.
- Exact root tests: exit 1 at esbuild config loading (spawn EPERM), no tests run. Native config + threads diagnostic also fails before collection, with 43 Vite Windows realpath spawn errors. Test-green status remains unverified.
- Native atlas alpha scan: minimum occupied row is 28 across idle, walk_run, knockout/0 and land/1. At canvas height 864, worst-case body top 578.24; painted edge 567; manifest edge 570.24. Clearance 11.24px from painted dirt, 8px from manifest road. At height 900: 602 vs 590.625, clearance 11.375px.
- Independent source review: no material defects; corrected comment to specify knockout/0.
- Browser verification blocked: browser access host unavailable; native Chrome tool access not approved. Temporary synthetic-data fixture removed and its dev server stopped. No visual claim is made.
- Existing/concurrent React, approval-log and asset changes belong to other work and were preserved. No staging or commits.
