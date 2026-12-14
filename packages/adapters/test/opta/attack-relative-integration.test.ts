import { describe, expect, it } from "vitest";

import type { MatchContext } from "@withqwerty/campos-schema";

import { fromOpta } from "../../src/index";
import { toStatsPerformOptaEvents } from "../../src/statsperform/helpers.js";

// Public Stats Perform MA3 data (kloppy test fixtures), Hamburger SV vs
// Sandhausen. Stats Perform / Opta F24-style events are encoded in the acting
// team's attacker-perspective frame, so they are read with `attackRelative`.
import raw from "../fixtures/statsperform/raw-match-events-full-hamburg-vs-sandhausen-ma3.json";

/**
 * Physical-correctness integration test.
 *
 * Attack-relative feeds encode every event in the acting team's
 * attacker-perspective frame (x=100 = goal being attacked). Passing events
 * through the adapter with `attackRelative: true` should preserve this
 * semantic, so shots must land in the correct canonical Campos y quadrant
 * regardless of which way the team attacks in the period:
 *
 *   - Esswein (away, P1) shoots from the attacker's right (raw y 15.5) →
 *     low Campos y, even though home attacks increasing-x (which would rotate
 *     an away shot if the feed were absolute).
 *   - Leibold (home, P1) shoots from the attacker's left (raw y 68.4) →
 *     high Campos y.
 *   - Bachmann's goal (away, P2) is central in front of the goal.
 */
describe("fromOpta.shots attack-relative integration — Hamburger SV vs Sandhausen", () => {
  const homeTeamId = raw.matchInfo.contestant.find((c) => c.position === "home")?.id;
  const awayTeamId = raw.matchInfo.contestant.find((c) => c.position === "away")?.id;
  if (homeTeamId == null || awayTeamId == null) {
    throw new Error("Fixture is missing a home or away contestant.");
  }

  const matchContext: MatchContext = {
    matchId: raw.matchInfo.id,
    homeTeamId,
    awayTeamId,
    attackRelative: true,
    periods: {
      firstHalf: { homeAttacksToward: "increasing-x" },
      secondHalf: { homeAttacksToward: "decreasing-x" },
    },
  };

  const shots = fromOpta.shots(
    toStatsPerformOptaEvents(raw.liveData.event),
    matchContext,
  );

  it("produces the expected number of plottable shots", () => {
    expect(shots).toHaveLength(33);
  });

  it("an away shot in P1 lands on the attacker's right and is not rotated", () => {
    const esswein = shots.find((s) => s.providerEventId === "2328591557");
    expect(esswein).toBeDefined();
    expect(esswein?.teamId).toBe(awayTeamId);
    expect(esswein?.playerName).toBe("A. Esswein");
    // Raw coordinates pass straight through.
    expect(esswein?.x).toBeCloseTo(85.4, 5);
    expect(esswein?.y).toBeCloseTo(15.5, 5);
    // Attacker's right = low Campos y.
    expect(esswein?.y).toBeLessThan(40);
  });

  it("a home shot in P1 lands on the attacker's left", () => {
    const leibold = shots.find((s) => s.providerEventId === "2328600385");
    expect(leibold).toBeDefined();
    expect(leibold?.teamId).toBe(homeTeamId);
    expect(leibold?.playerName).toBe("T. Leibold");
    // Attacker's left = high Campos y.
    expect(leibold?.y).toBeGreaterThan(60);
    expect(leibold?.x).toBeGreaterThan(70);
  });

  it("a P2 goal is central and near the goal", () => {
    // The second half flips the period direction; attack-relative output must
    // still carry the raw coordinates.
    const bachmann = shots.find((s) => s.providerEventId === "2328657401");
    expect(bachmann).toBeDefined();
    expect(bachmann?.playerName).toBe("J. Bachmann");
    expect(bachmann?.period).toBe(2);
    expect(bachmann?.outcome).toBe("goal");
    expect(bachmann?.x).toBeGreaterThan(88);
    expect(bachmann?.y).toBeGreaterThan(35);
    expect(bachmann?.y).toBeLessThan(65);
  });

  it("every shot carries high Campos x (all in the attacking half)", () => {
    // Attack-relative feeds put every shot toward x=100. This is a cheap
    // smoke test that the adapter didn't accidentally flip x.
    for (const shot of shots) {
      expect(shot.x).toBeGreaterThan(50);
    }
  });
});
