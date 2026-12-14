These fixtures are intended to be real provider fragments from public sources.

- `statsbomb/raw-shots-bayer-leverkusen-vs-werder-bremen.json`: real StatsBomb open-data shot fixture from match `3895302`.
- `statsbomb/raw-match-events-sample.json`: compact real mixed-event StatsBomb fixture from the same match, curated to cover pass and shot mappings plus future raw kinds like carry, duel, interception, foul, goalkeeper, clearance, and substitution.
- `statsbomb/raw-match-lineups-barcelona-vs-alaves.json`: compact real StatsBomb open-data lineup fixture from match `15946`, keeping selected match-day squad entries plus `Starting XI`, `Tactical Shift`, and `Substitution` events for `matchLineups()` coverage.
- `statsbomb/raw-direct-free-kicks-barcelona-vs-alaves.json`: focused direct free-kick shot coverage from match `15946`, including a scored free kick.
- `statsbomb/raw-extra-time-argentina-vs-france.json`: focused extra-time shot coverage.
- `statsbomb/raw-penalty-ecuador-vs-senegal.json`: focused penalty shot coverage.
- `wyscout/raw-match-arsenal-v-southampton.json`: match-scoped Wyscout open-data extract from the England league dump, kept for future adapter and cross-provider parity work.
- `wyscout/raw-lookups-arsenal-v-southampton.json`: compact Wyscout `players.json` and `teams.json` lookup slice for the same match, used to enrich `matchLineups()` with player and team labels plus coarse role codes.

When adding new adapter behavior, prefer extending one of these public fixtures or introducing another sourced fragment with provenance in its top-level `source` block.
