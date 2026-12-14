import { describe, expect, it } from "vitest";

import { fromOpta } from "../../src/opta/index.js";
import { parseOptaSquads } from "../../src/opta/parse-squads.js";

import {
  AWAY_TEAM_NAME,
  HOME_TEAM_ID,
  HOME_TEAM_NAME,
  awayLineupEvent,
  homeLineupEvent,
  squadsFile,
} from "./statsperform-lineups";

// Public Stats Perform (kloppy test data) Hamburger SV vs Sandhausen lineup
// events and squads; see ./statsperform-lineups.ts.
const GOALKEEPER_ID = "8b60vtt1stnmt2uoj0f4lh49h"; // Daniel Heuer Fernandes, shirt 1
const CAPTAIN_ID = "do9g7p0jtcfngmvq1uzy2tqdx"; // S. Schonlau, home captain

describe("parseOptaSquads", () => {
  it("returns an index keyed by player ID", () => {
    const index = parseOptaSquads(squadsFile);
    expect(index.get(GOALKEEPER_ID)).toBeDefined();
    expect(index.get(CAPTAIN_ID)).toBeDefined();
  });

  it("includes matchName as the primary label", () => {
    const index = parseOptaSquads(squadsFile);
    const goalkeeper = index.get(GOALKEEPER_ID);
    expect(goalkeeper?.label).toBe("Daniel Heuer Fernandes");
  });

  it("includes shirt number", () => {
    const index = parseOptaSquads(squadsFile);
    const goalkeeper = index.get(GOALKEEPER_ID);
    expect(goalkeeper?.number).toBe(1);
  });

  it("includes team context", () => {
    const index = parseOptaSquads(squadsFile);
    const goalkeeper = index.get(GOALKEEPER_ID);
    expect(goalkeeper?.teamId).toBe(HOME_TEAM_ID);
    expect(goalkeeper?.teamName).toBe(HOME_TEAM_NAME);
  });

  it("skips non-player entries (coaches, staff)", () => {
    const withCoach = {
      squad: [
        {
          contestantId: "team1",
          contestantName: "Test",
          contestantCode: "TST",
          person: [
            {
              id: "p1",
              firstName: "A",
              lastName: "B",
              matchName: "B",
              position: "Goalkeeper",
              type: "player",
              shirtNumber: 1,
              active: "yes",
            },
            {
              id: "c1",
              firstName: "C",
              lastName: "D",
              matchName: "D",
              position: "Manager",
              type: "coach",
              shirtNumber: 0,
              active: "yes",
            },
          ],
        },
      ],
    };
    const index = parseOptaSquads(withCoach);
    expect(index.get("p1")).toBeDefined();
    expect(index.get("c1")).toBeUndefined();
  });

  it("throws on malformed input (no `squad` key)", () => {
    expect(() =>
      parseOptaSquads({} as unknown as Parameters<typeof parseOptaSquads>[0]),
    ).toThrow(/missing `squad`/);
  });
});

describe("fromOpta.formations", () => {
  const squads = parseOptaSquads(squadsFile);

  it("decodes an Opta typeId 34 lineup event", () => {
    const result = fromOpta.formations(homeLineupEvent, { squads });
    // The home side's formation in the fixture match is Opta ID 4 → "433".
    expect(result.formation).toBe("433");
    expect(result.players).toHaveLength(11);
  });

  it("assigns each starter an explicit slot 1-11", () => {
    const result = fromOpta.formations(homeLineupEvent, { squads });
    const slots = result.players.map((p) => p.slot).sort((a, b) => (a ?? 0) - (b ?? 0));
    expect(slots).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });

  it("populates positionCode from the mplsoccer table", () => {
    const result = fromOpta.formations(homeLineupEvent, { squads });
    expect(result.players.find((p) => p.slot === 1)?.positionCode).toBe("GK");
  });

  it("populates label from the squad index", () => {
    const result = fromOpta.formations(homeLineupEvent, { squads });
    const withLabels = result.players.filter((p) => p.label != null).length;
    expect(withLabels).toBe(11);
  });

  it("populates jersey numbers from qualifier 59", () => {
    const result = fromOpta.formations(homeLineupEvent, { squads });
    expect(result.players.every((p) => typeof p.number === "number")).toBe(true);
    // Slot 1 is the goalkeeper, jersey 1.
    expect(result.players.find((p) => p.slot === 1)?.number).toBe(1);
  });

  it("populates playerId for every starter", () => {
    const result = fromOpta.formations(homeLineupEvent, { squads });
    expect(
      result.players.every(
        (p) => typeof p.playerId === "string" && p.playerId.length > 0,
      ),
    ).toBe(true);
  });

  it("marks exactly one captain from qualifier 194", () => {
    const result = fromOpta.formations(homeLineupEvent, { squads });
    const captains = result.players.filter((p) => p.captain === true);
    expect(captains).toHaveLength(1);
    // Schonlau is the home captain in the fixture.
    expect(captains[0]?.playerId).toBe(CAPTAIN_ID);
  });

  it("throws on missing qualifier 130", () => {
    const broken = {
      ...homeLineupEvent,
      qualifier: homeLineupEvent.qualifier.filter((q) => q.qualifierId !== 130),
    };
    expect(() => fromOpta.formations(broken, { squads })).toThrow(/qualifier 130/);
  });

  it("throws on missing qualifier 30", () => {
    const broken = {
      ...homeLineupEvent,
      qualifier: homeLineupEvent.qualifier.filter((q) => q.qualifierId !== 30),
    };
    expect(() => fromOpta.formations(broken, { squads })).toThrow(/qualifier 30/);
  });

  it("throws on unknown Opta formation ID", () => {
    const broken = {
      ...homeLineupEvent,
      qualifier: homeLineupEvent.qualifier.map((q) =>
        q.qualifierId === 130 ? { ...q, value: "999" } : q,
      ),
    };
    expect(() => fromOpta.formations(broken, { squads })).toThrow(
      /unknown Opta formation ID/,
    );
  });

  it("returns label: undefined for players not in the squad index", () => {
    const emptySquads = new Map();
    const result = fromOpta.formations(homeLineupEvent, {
      squads: emptySquads,
    });
    // Does NOT throw, and still has slot + positionCode + playerId.
    expect(result.players[0]?.label).toBeUndefined();
    expect(result.players[0]?.slot).toBeDefined();
    expect(result.players[0]?.positionCode).toBeDefined();
    expect(result.players[0]?.playerId).toBeDefined();
  });

  it("populates teamLabel from the squad context when available", () => {
    const result = fromOpta.formations(homeLineupEvent, { squads });
    expect(result.teamLabel).toBe(HOME_TEAM_NAME);
  });

  it("leaves teamLabel undefined when no lineup player is in the squad index", () => {
    const emptySquads = new Map();
    const result = fromOpta.formations(homeLineupEvent, {
      squads: emptySquads,
    });
    expect(result.teamLabel).toBeUndefined();
  });

  it("decodes the away lineup event (Sandhausen 451)", () => {
    const result = fromOpta.formations(awayLineupEvent, { squads });
    // The away side's formation in the fixture match is Opta ID 5 → "451".
    expect(result.formation).toBe("451");
    expect(result.players).toHaveLength(11);
    expect(result.teamLabel).toBe(AWAY_TEAM_NAME);
  });
});
