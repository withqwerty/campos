import { describe, expect, it } from "vitest";

import { validatePeriod } from "../../src/shared/normalize";

describe("validatePeriod", () => {
  it("passes through every supported football period (1 through 5)", () => {
    expect(validatePeriod(1, "statsbomb")).toBe(1);
    expect(validatePeriod(2, "statsbomb")).toBe(2);
    expect(validatePeriod(3, "statsbomb")).toBe(3);
    expect(validatePeriod(4, "statsbomb")).toBe(4);
    expect(validatePeriod(5, "statsbomb")).toBe(5);
  });

  it("throws with the provider name embedded in the message", () => {
    expect(() => validatePeriod(0, "statsbomb")).toThrow(/statsbomb/);
    expect(() => validatePeriod(6, "statsbomb")).toThrow(/statsbomb/);
    expect(() => validatePeriod(-1, "wyscout")).toThrow(/wyscout/);
  });

  it("throws on non-integer period values", () => {
    expect(() => validatePeriod(2.5, "statsbomb")).toThrow();
    expect(() => validatePeriod(1.1, "statsbomb")).toThrow();
  });

  it("throws on non-finite period values", () => {
    expect(() => validatePeriod(Number.NaN, "statsbomb")).toThrow();
    expect(() => validatePeriod(Number.POSITIVE_INFINITY, "statsbomb")).toThrow();
    expect(() => validatePeriod(Number.NEGATIVE_INFINITY, "statsbomb")).toThrow();
  });

  it("includes the offending value in the thrown message", () => {
    expect(() => validatePeriod(7, "statsbomb")).toThrow(/7/);
    expect(() => validatePeriod(2.5, "statsbomb")).toThrow(/2\.5/);
  });
});
