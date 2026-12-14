# React Basic Example

Minimal Campos flow:

```tsx
import { fromStatsBomb } from "@withqwerty/campos-adapters";
import { ShotMap } from "@withqwerty/campos-react";

const shots = fromStatsBomb.shots(rawEvents, matchInfo);

export function Example() {
  return <ShotMap shots={shots} />;
}
```

Use this pattern when wiring raw StatsBomb event data into the default React primitive.
