# Duck Race approved host UI implementation plan

**Goal:** Apply the approved 2026-12-01 host canvas to countdown/racing React DOM only.
**Architecture:** HostRaceScreen composes a compact HUD, unchanged PhaserView, snapshot minimap, full leaderboard and a timed archival story overlay. All state is presentation only.
**Spec:** docs/duck-race/phaser/APPROVALS.md (host screen canvas v3), design-preview/duck-race-host-v1/ and the user task.

- [x] Add host-only components and CSS; reuse WardrobePortrait and bundled fonts/photos, copy BAC content and keyframes.
- [x] Branch Room and RoomHeader only for host countdown/racing; preserve player/lobby/results paths.
- [ ] Verify DOM density at 1600×900 and 1280×720, rank changes, story placement/timing and reduced motion where browser tooling permits.
- [x] Run npm run build -w frontend, npm run lint -w frontend and npm test. Review diff and report exact evidence.

Constraints: no scene/backend/shared/design-preview changes, dependencies, external assets, staging or commits. Existing unrelated edits stay intact. The approved canvas supplies the design; no new design approval is needed. Perform inline implementation and browser checks for this reversible view-only change.

Verification: native-config frontend build passed; exact build failed spawn EPERM; lint exit 0 with warnings; exact backend test and standard alternate runners blocked EPERM. Existing duck-quiz-playtest-regression.cjs passed. Four real-component SSR checks passed (50 rows, minimap50/top5, all five portraits, full-unity composition). Read-only reviewer found no important flaws; action-only header no longer carries q4-hud. DOM measurements/visual review were not performed because browser host was unavailable and native Chrome access was denied. Concurrent scene edits belong to another task and were left alone. No staging/commits.
