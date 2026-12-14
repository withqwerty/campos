# @withqwerty/campos-adapters

Provider-specific football data normalization for TypeScript.

`@withqwerty/campos-adapters` turns raw StatsBomb, Wyscout, Second Spectrum and
Metrica payloads into stable first-stage Campos products such as
`Event[]`, `ShotEvent[]`, `PassEvent[]`, `MatchLineups`, `FormationTeamData`, and
`MatchSummary`.

Use the outputs with Campos UI, or use them directly in your own TS workflows for
reports, custom React views, service-layer transforms, or downstream analysis. The
adapter layer is not renderer-bound.

Campos has learned from `kloppy`, with thanks, especially on provider
normalization seams and coordinate handling. Campos does not aim to replace
`kloppy` or become "`kloppy` for TypeScript". The adapter goal is narrower:
stable TypeScript-first first-stage packets that are directly useful in UI,
application, and report workflows. Parity matters only on the provider seams
Campos intentionally adopts.

## Product model

Campos uses a two-stage data model:

- first-stage products from adapters: canonical football packets
- second-stage products from core or app code: pass networks, xG timelines, KPI
  summaries, report-specific aggregates

Good adapter methods look like:

- `events()`
- `shots()`
- `passes()`
- `matchLineups()`
- `matchSummary()`

Bad adapter methods usually look like chart-shaped packets:

- `passNetworkData()`
- `xgTimelineData()`

## Current surface

### Second Spectrum

- `fromSecondSpectrum.trackingFrame(frame, context)`
- `fromSecondSpectrum.trackingFrames(frames, context)`
- `fromSecondSpectrum.physicalWindow(row, context)`
- `fromSecondSpectrum.physicalWindows(rows, context)`
- `fromSecondSpectrum.physicalSummaryWindow(row, context)`
- `fromSecondSpectrum.physicalSummaryWindows(rows, context)`
- `fromSecondSpectrum.physicalTeamSplitWindows(block, context)`
- `fromSecondSpectrum.physicalTeamSplitBlocks(blocks, context)`
- `fromSecondSpectrum.sequenceMoment(moment, context)`
- `fromSecondSpectrum.sequenceMoments(moments, context)`
- `fromSecondSpectrum.teamShapeSnapshot(snapshot, context)`
- `fromSecondSpectrum.teamShapeSnapshots(snapshots, context)`
- `fromSecondSpectrum.metricToCampos(point, pitchDimensions)`

Notes:

- Tracking frames are normalised into an absolute full-pitch frame because a
  freeze contains both teams at once. This is intentionally different from
  attacker-relative event coordinates.
- Physical windows expose distance, HSR, sprinting, high-intensity runs,
  HSR-count, and sprint-count metrics as stable nullable fields so consumers can
  compare load and repeated-effort bins without provider-specific key checks.
- `physicalSummaryWindow(s)` maps parsed player summary rows into full-match
  player windows. `physicalTeamSplitWindow(s)` maps parsed team split blocks into
  five-minute-style bins and preserves ambiguous provider split indices, including
  repeated half-time labels.
- Raw JSONL ball speed is normalised from its provider singleton array. Frames
  with the documented `z: -10` untracked-ball sentinel expose `ball: null`.
- Every player must carry a stable provider identity (`playerId`, `ssiId`, or
  `crosswalkPlayerId`); the adapter rejects malformed frames instead of inventing colliding
  placeholder identities. Other missing ball values, speeds, and provider
  metadata remain explicit.
- Sequence moments only sync event IDs, tracking frame IDs, video time, evidence,
  and caveats. Tactical classifications remain consumer-owned derived products.
- Team-shape snapshots carry reusable visual overlays for average line proxies,
  centroids, convex-hull polygons, movement arrows, movement-derived facing
  hints, and candidate ball-to-receiver lanes. They preserve caveats and
  provenance, and deliberately avoid tactical labels such as repeatability,
  intent, body orientation, or value.

### StatsBomb

- `fromStatsBomb.events(events, matchInfo)`
- `fromStatsBomb.shots(events, matchInfo)`
- `fromStatsBomb.passes(events, matchInfo)`
- `fromStatsBomb.freezeFrames(threeSixtyFrames, matchInfo)`
- `fromStatsBomb.matchLineups(lineups, events, matchInfo)`
- `fromStatsBomb.formations(lineups, events, matchInfo, side)`

Notes:

- Cleanest current event envelope.
- Carries are first-class inside `events()`.
- `matchLineups()` now ships as the honest multi-payload lineup surface:
  the separate lineup feed provides the match-day squad, while `Starting XI`,
  `Substitution`, and `Tactical Shift` events provide formation and lineup changes.
- `formations()` now ships as a narrow projection from that richer team-sheet surface.
- `freezeFrames()` maps event-linked 360 records into an event-attacking packet
  with anonymous participant roles and an optional camera-visible polygon. It
  does not fabricate player identities or claim continuous-tracking parity.
- Current StatsBomb lineup support is narrow:
  no captain flag, no explicit player coordinates, and no promise of full tactical-state reconstruction.

### Wyscout

- `fromWyscout.events(matchData, matchInfo?)`
- `fromWyscout.shots(matchData, matchInfo?)`
- `fromWyscout.passes(matchData, matchInfo?)`
- `fromWyscout.matchLineups(matchData, { players, teams, matchId? })`

Notes:

- Most inference-heavy current provider.
- Tag and subevent interpretation matter more than coordinate handling.
- `matchLineups()` now ships as a narrow public-dataset seam built from
  `match.teamsData.formation` plus optional `players.json` and `teams.json`
  lookup slices.
- Current Wyscout lineup support is intentionally narrower than the other providers:
  no formation label, no shirt numbers, no captain flag, and no explicit formation coordinates.

## Example

```ts
import { fromStatsBomb } from "@withqwerty/campos-adapters";

const shots = fromStatsBomb.shots(rawEvents, matchInfo);
const passes = fromStatsBomb.passes(rawEvents, matchInfo);
const events = fromStatsBomb.events(rawEvents, matchInfo);
```

From there you can:

- render Campos components directly
- filter or aggregate the canonical packets in your own app
- compute second-stage products in your own app, or use the current helper/chart surface exported from `@withqwerty/campos-react` where that API is explicitly supported

## Fixtures

Use raw event fragments under `test/fixtures/` when expanding coverage. Avoid computed
or post-processed source files.

Current provider fixtures include:

- StatsBomb open-data fragments for regulation shots, penalties, and extra-time/shootout behavior
- Wyscout v2 fragments for tag-driven event normalization

Keep provider payloads verbatim inside fixture files where possible. Only the small
wrapper metadata for provenance and match identification should be reduced.
