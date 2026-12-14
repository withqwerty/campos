import { clampToCamposRange } from "@withqwerty/campos-schema";

export { clampToCamposRange };

/**
 * Convert StatsBomb coordinates (120 x 80) to Campos range (0-100 x 0-100).
 *
 * StatsBomb uses a TOP_LEFT origin with y increasing downward (top of pitch
 * at y=0, bottom at y=80) and always stores events in attacker-perspective
 * form (action-executing team attacks toward increasing x).
 *
 * The Campos canonical frame has y=0 = attacker's right (physical bottom
 * when attacking left-to-right), so StatsBomb's y must be inverted:
 * StatsBomb y=80 (bottom, attacker's right) → Campos y=0.
 */
export function statsBombToCampos(x: number, y: number): { x: number; y: number } {
  return {
    x: clampToCamposRange((x / 120) * 100),
    y: clampToCamposRange(100 - (y / 80) * 100),
  };
}
