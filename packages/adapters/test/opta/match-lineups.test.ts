import { describe, expect, it } from "vitest";

import { fromOpta } from "../../src/opta/index.js";
import { parseOptaSquads } from "../../src/opta/parse-squads.js";
import type { RawOptaLineupPair } from "../../src/opta/index.js";

import {
  AWAY_TEAM_ID,
  AWAY_TEAM_NAME,
  HOME_TEAM_ID,
  HOME_TEAM_NAME,
  MATCH_ID,
  lineupPair as lineups,
  squadsFile,
} from "./statsperform-lineups";

// Public Stats Perform (kloppy test data) Hamburger SV vs Sandhausen lineup
// events and squads; see ./statsperform-lineups.ts.
const squads = parseOptaSquads(squadsFile);

describe("fromOpta.matchLineups", () => {
  it("decodes paired lineup events into home and away team sheets", () => {
    const result = fromOpta.matchLineups(lineups, {
      squads,
      matchId: MATCH_ID,
    });

    expect(result.matchId).toBe(MATCH_ID);
    expect(result.home?.teamId).toBe(HOME_TEAM_ID);
    expect(result.away?.teamId).toBe(AWAY_TEAM_ID);
    expect(result.home?.formation).toBe("433");
    expect(result.away?.formation).toBe("451");
  });

  it("splits both teams into starters and bench", () => {
    const result = fromOpta.matchLineups(lineups, { squads });

    expect(result.home?.starters).toHaveLength(11);
    expect(result.home?.bench).toHaveLength(9);
    expect(result.away?.starters).toHaveLength(11);
    expect(result.away?.bench).toHaveLength(9);
  });

  it("keeps captain and team label from lineup qualifiers plus squad join", () => {
    const result = fromOpta.matchLineups(lineups, { squads });
    const captain = result.home?.starters.find((player) => player.captain);

    expect(result.home?.teamLabel).toBe(HOME_TEAM_NAME);
    expect(result.away?.teamLabel).toBe(AWAY_TEAM_NAME);
    expect(result.home?.captainPlayerId).toBe("do9g7p0jtcfngmvq1uzy2tqdx");
    expect(captain?.playerId).toBe("do9g7p0jtcfngmvq1uzy2tqdx");
    expect(captain?.label).toBe("S. Schonlau");
  });

  it("maps starter slot and position code but does not invent coordinates", () => {
    const result = fromOpta.matchLineups(lineups, { squads });
    const goalkeeper = result.home?.starters.find((player) => player.slot === 1);

    expect(goalkeeper?.playerId).toBe("8b60vtt1stnmt2uoj0f4lh49h");
    expect(goalkeeper?.positionCode).toBe("GK");
    expect(goalkeeper?.x).toBeUndefined();
    expect(goalkeeper?.y).toBeUndefined();
  });

  it("keeps bench ordering from the raw q30/q59 lists and marks them non-starters", () => {
    const result = fromOpta.matchLineups(lineups, { squads });
    const firstBench = result.home?.bench[0];

    expect(firstBench?.playerId).toBe("3xq9irm7o2mp3zdlw4qt5plka");
    expect(firstBench?.label).toBe("T. Doyle");
    expect(firstBench?.number).toBe(8);
    expect(firstBench?.starter).toBe(false);
    expect(firstBench?.slot).toBeUndefined();
  });

  it("does not invent substitution or rating metadata in the first Opta version", () => {
    const result = fromOpta.matchLineups(lineups, { squads });
    const starter = result.home?.starters[0];
    const bench = result.home?.bench[0];

    expect(starter?.minuteOn).toBeUndefined();
    expect(starter?.minuteOff).toBeUndefined();
    expect(starter?.rating).toBeUndefined();
    expect(bench?.substitutedIn).toBeUndefined();
    expect(bench?.substitutedOut).toBeUndefined();
  });

  it("throws on missing qualifier 131 because starter/bench split depends on it", () => {
    const broken: RawOptaLineupPair = {
      ...lineups,
      home: {
        ...lineups.home,
        qualifier: lineups.home.qualifier.filter((q) => q.qualifierId !== 131),
      },
    };

    expect(() => fromOpta.matchLineups(broken, { squads })).toThrow(/qualifier 131/);
  });

  it("leaves labels undefined when the squad index is empty", () => {
    const result = fromOpta.matchLineups(lineups, { squads: new Map() });

    expect(result.home?.teamLabel).toBeUndefined();
    expect(result.home?.starters[0]?.label).toBeUndefined();
    expect(result.home?.starters[0]?.slot).toBeDefined();
  });
});
