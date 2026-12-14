# @withqwerty/campos-schema

Canonical football entity schemas and generated TypeScript types for Campos.

## Scope

- JSON schemas under `schema/*.schema.json`
- generated TS types under `src/generated.ts`
- shared schema-level helpers in `src/index.ts`

## Second-stage visual contracts

Some schemas describe reusable visual packets that are computed by an
application after provider normalisation, rather than directly emitted by a
provider adapter. `PlayerSurfaceSnapshot` is one of these: it bundles lineups,
average event-touch positions, inferred passing-network geometry, and
evidence-backed role tags while keeping tactical interpretation in the consuming
app.

## Common Commands

```bash
pnpm --filter @withqwerty/campos-schema generate
pnpm --filter @withqwerty/campos-schema build
```

Update the source schema files first. Do not hand-edit `src/generated.ts`.
