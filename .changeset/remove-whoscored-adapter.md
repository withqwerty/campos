---
"@withqwerty/campos-adapters": minor
"@withqwerty/campos-schema": minor
"@withqwerty/campos-react": minor
---

Removed the WhoScored, Opta, Stats Perform, FBref, Sofascore and Understat adapters (`fromWhoScored`, `fromOpta`, `fromStatsPerform`, `fromFbref`, `fromSofascore`, `fromUnderstat`), together with the Impect and Sportec adapters, which depended on the Opta adapter. The `./whoscored` and `./opta` subpath exports and all provider-specific helpers are gone (including `statsPerformGoalMouthToCampos`, the Opta formation slot-id helpers and the Opta event-surface types).

Other breaking changes: the ShotMap preset `"opta"` is now `"hollow"` (also the default), `shotMapRecipes.opta` is now `shotMapRecipes.hollow`, `xgTimelineRecipes.understat` is now `xgTimelineRecipes.scoreStrip`, and the tracking snapshot fields `optaId` and `receiverOptaId` are now `crosswalkPlayerId` and `receiverCrosswalkPlayerId`. Supported adapters are StatsBomb, Wyscout, Second Spectrum and Metrica.
