import { describe, expect, it } from "vitest";

import type { MatchContext } from "@withqwerty/campos-schema";

import { fromOpta } from "../../src/index";
import { toStatsPerformOptaEvents } from "../../src/statsperform/helpers.js";

import matchEventsSample from "../fixtures/opta/raw-match-events-sample.json";
// Public Stats Perform MA3 data (kloppy test fixtures): same F24-style event
// fields that fromOpta consumes.
import hamburgVsSandhausen from "../fixtures/statsperform/raw-match-events-full-hamburg-vs-sandhausen-ma3.json";

const hamburgHomeId = "75xi6hloabmnjn2kzgj1g8h1s";
const hamburgAwayId = "884uzyf1wosc7ykji6e18gifp";
const hamburgEvents = toStatsPerformOptaEvents(hamburgVsSandhausen.liveData.event);
// Hamburger SV (home) attack increasing-x in P1 and decreasing-x in P2.
const hamburgContext: MatchContext = {
  matchId: hamburgVsSandhausen.matchInfo.id,
  homeTeamId: hamburgHomeId,
  awayTeamId: hamburgAwayId,
  periods: {
    firstHalf: { homeAttacksToward: "increasing-x" },
    secondHalf: { homeAttacksToward: "decreasing-x" },
  },
};

describe("fromOpta.shots", () => {
  it("maps qualifier 140/141 to endX/endY when the Opta feed includes shot end coordinates", () => {
    const [home, away] = matchEventsSample.matchInfo.contestant as unknown as [
      { id: string },
      { id: string },
    ];
    const shots = fromOpta.shots(
      matchEventsSample.liveData.event,
      buildMatchContext(home.id, away.id, matchEventsSample.matchInfo.id),
    );

    const withEnd = shots.find((s) => s.providerEventId === "1010");
    expect(withEnd).toBeDefined();
    expect(withEnd?.endX).toBeTypeOf("number");
    expect(withEnd?.endY).toBeTypeOf("number");
  });

  function buildMatchContext(
    homeTeamId: string,
    awayTeamId: string,
    matchId: string,
  ): MatchContext {
    return {
      matchId,
      homeTeamId,
      awayTeamId,
      periods: {
        firstHalf: { homeAttacksToward: "decreasing-x" },
        secondHalf: { homeAttacksToward: "increasing-x" },
      },
    };
  }

  it("normalizes raw Opta shot events into Campos shot entities", () => {
    const shots = fromOpta.shots(hamburgEvents, hamburgContext);

    // 33 shot-type events (typeIds 13, 15, 16) in the full match.
    expect(shots).toHaveLength(33);

    // Away shot in P1 where home attacks increasing-x → rotated 180°.
    expect(shots[0]).toMatchObject({
      kind: "shot",
      id: `${hamburgVsSandhausen.matchInfo.id}:2328591557`,
      teamId: hamburgAwayId,
      playerName: "A. Esswein",
      outcome: "blocked",
      bodyPart: "right-foot",
      context: "regular-play",
      xg: null,
    });
    expect(shots[0]?.x).toBeCloseTo(14.6, 5);
    expect(shots[0]?.y).toBeCloseTo(84.5, 5);

    // Home shot in P1 where home attacks increasing-x → no rotation.
    expect(shots[1]).toMatchObject({
      id: `${hamburgVsSandhausen.matchInfo.id}:2328592323`,
      teamId: hamburgHomeId,
      playerName: "M. Wintzheimer",
      outcome: "saved",
      bodyPart: "head",
      x: 92.1,
      y: 34.9,
      isOwnGoal: false,
    });

    const cornerShot = shots.find((shot) => shot.providerEventId === "2328613905");
    expect(cornerShot).toMatchObject({
      playerName: "M. Wintzheimer",
      outcome: "saved",
      bodyPart: "right-foot",
      context: "from-corner",
    });

    const offTarget = shots.find((shot) => shot.providerEventId === "2328594985");
    expect(offTarget).toMatchObject({
      playerName: "R. Glatzel",
      outcome: "off-target",
    });
  });

  it("reports the three goals of the full match, including the penalty", () => {
    const shots = fromOpta.shots(hamburgEvents, hamburgContext);

    const goals = shots.filter((shot) => shot.outcome === "goal");
    expect(goals.map((shot) => shot.playerName)).toEqual([
      "D. Kinsombi",
      "J. Bachmann",
      "M. Heyer",
    ]);
    expect(shots.find((shot) => shot.providerEventId === "2328646979")).toMatchObject({
      context: "penalty",
      isPenalty: true,
    });
  });

  it("drops own goals from the shot adapter output", () => {
    const events = [
      {
        id: 21,
        eventId: 21,
        typeId: 16,
        periodId: 1,
        timeMin: 30,
        timeSec: 0,
        contestantId: "home",
        outcome: 1,
        x: 3,
        y: 50,
        qualifier: [{ qualifierId: 28 }],
      },
    ];
    const context = buildMatchContext("home", "away", "m1");

    expect(fromOpta.shots(events, context)).toEqual([]);
  });

  it("reads xG when the raw Opta event carries qualifier 213", () => {
    const shots = fromOpta.shots(
      [
        {
          id: 22,
          eventId: 22,
          typeId: 16,
          periodId: 1,
          timeMin: 18,
          timeSec: 30,
          contestantId: "away",
          outcome: 1,
          x: 88,
          y: 46,
          qualifier: [{ qualifierId: 20 }, { qualifierId: 213, value: "0.24" }],
        },
      ],
      // Away attacks increasing-x in P1 → no rotation, raw y preserved.
      buildMatchContext("home", "away", "m1"),
    );

    expect(shots).toHaveLength(1);
    expect(shots[0]).toMatchObject({
      kind: "shot",
      outcome: "goal",
      xg: 0.24,
      bodyPart: "right-foot",
      y: 46,
    });
  });

  it("attack-relative context: passes x and y through unchanged", () => {
    // Opta EG feeds are pre-normalized: every event is already in the
    // acting team's attacker-perspective frame. The adapter just passes
    // coordinates through. Period direction is irrelevant for this path.
    const shots = fromOpta.shots(
      [
        {
          id: 1,
          eventId: 1,
          typeId: 16,
          periodId: 1,
          timeMin: 40,
          timeSec: 14,
          contestantId: "home",
          outcome: 1,
          x: 92.7,
          y: 49.0,
          playerName: "Player One",
          qualifier: [{ qualifierId: 321, value: "0.094" }, { qualifierId: 15 }],
        },
        {
          id: 2,
          eventId: 2,
          typeId: 16,
          periodId: 2,
          timeMin: 84,
          timeSec: 2,
          contestantId: "away",
          outcome: 1,
          x: 89.5,
          y: 49.8,
          playerName: "Player Two",
          qualifier: [{ qualifierId: 321, value: "0.099" }, { qualifierId: 20 }],
        },
      ],
      {
        matchId: "m1",
        homeTeamId: "home",
        awayTeamId: "away",
        attackRelative: true,
        periods: {
          firstHalf: { homeAttacksToward: "increasing-x" },
          secondHalf: { homeAttacksToward: "increasing-x" },
        },
      },
    );

    expect(shots).toHaveLength(2);
    expect(shots[0]?.x).toBeCloseTo(92.7, 1);
    expect(shots[0]?.y).toBeCloseTo(49.0, 1);
    expect(shots[0]?.xg).toBe(0.094);
    expect(shots[1]?.x).toBeCloseTo(89.5, 1);
    expect(shots[1]?.y).toBeCloseTo(49.8, 1);
    expect(shots[1]?.xg).toBe(0.099);
  });

  it("reads xG when the raw Opta event carries qualifier 321 (EG feed variant)", () => {
    const shots = fromOpta.shots(
      [
        {
          id: 19,
          eventId: 19,
          typeId: 13,
          periodId: 1,
          timeMin: 1,
          timeSec: 18,
          contestantId: "home",
          outcome: 1,
          x: 75.5,
          y: 75.3,
          playerName: "Player Three",
          qualifier: [{ qualifierId: 72 }, { qualifierId: 321, value: "0.0225" }],
        },
      ],
      {
        matchId: "m1",
        homeTeamId: "home",
        awayTeamId: "away",
        periods: {
          firstHalf: { homeAttacksToward: "decreasing-x" },
          secondHalf: { homeAttacksToward: "increasing-x" },
        },
      },
    );

    expect(shots).toHaveLength(1);
    expect(shots[0]?.xg).toBe(0.0225);
  });

  it("normalizes StatsPerform goal-mouth qualifiers into the canonical goal frame", () => {
    const shots = fromOpta.shots(
      [
        {
          id: 10,
          eventId: 10,
          typeId: 15,
          periodId: 1,
          timeMin: 22,
          timeSec: 5,
          contestantId: "home",
          outcome: 1,
          x: 90.1,
          y: 48.8,
          playerName: "Forward",
          qualifier: [
            { qualifierId: 72 },
            { qualifierId: 102, value: "52.1" },
            { qualifierId: 103, value: "18.4" },
          ],
        },
      ],
      {
        matchId: "m1",
        homeTeamId: "home",
        awayTeamId: "away",
        periods: {
          firstHalf: { homeAttacksToward: "increasing-x" },
          secondHalf: { homeAttacksToward: "increasing-x" },
        },
      },
    );

    expect(shots).toHaveLength(1);
    expect(shots[0]?.goalMouthY).toBe(28.1);
    expect(shots[0]?.goalMouthZ).toBe(48.4);
  });

  it("throws when period direction context is missing", () => {
    expect(() =>
      fromOpta.shots([], {
        matchId: "m1",
        homeTeamId: "home",
        awayTeamId: "away",
      }),
    ).toThrow(/firstHalf\/secondHalf/);
  });

  it("flips second-half shots into Campos attacking direction", () => {
    const shots = fromOpta.shots(
      [
        {
          id: 10,
          eventId: 10,
          typeId: 13,
          periodId: 2,
          timeMin: 47,
          timeSec: 2,
          contestantId: "away",
          outcome: 0,
          x: 18,
          y: 30,
        },
      ],
      {
        matchId: "m1",
        homeTeamId: "home",
        awayTeamId: "away",
        periods: {
          firstHalf: { homeAttacksToward: "decreasing-x" },
          secondHalf: { homeAttacksToward: "increasing-x" },
        },
      },
    );

    expect(shots[0]).toMatchObject({
      x: 82,
      y: 70,
    });
  });

  it("maps penalty context ahead of generic set-piece flags", () => {
    const shots = fromOpta.shots(
      [
        {
          id: 11,
          eventId: 11,
          typeId: 15,
          periodId: 1,
          timeMin: 12,
          timeSec: 0,
          contestantId: "home",
          outcome: 1,
          x: 89,
          y: 50,
          qualifier: [{ qualifierId: 9 }, { qualifierId: 24 }],
        },
      ],
      {
        matchId: "m1",
        homeTeamId: "home",
        awayTeamId: "away",
        periods: {
          firstHalf: { homeAttacksToward: "decreasing-x" },
          secondHalf: { homeAttacksToward: "increasing-x" },
        },
      },
    );

    expect(shots[0]?.context).toBe("penalty");
    expect(shots[0]?.isPenalty).toBe(true);
  });

  it("rejects unsupported periods instead of casting them through", () => {
    expect(() =>
      fromOpta.shots(
        [
          {
            id: 12,
            eventId: 12,
            typeId: 13,
            periodId: 6,
            timeMin: 90,
            timeSec: 0,
            contestantId: "home",
            outcome: 0,
            x: 70,
            y: 40,
          },
        ],
        {
          matchId: "m1",
          homeTeamId: "home",
          awayTeamId: "away",
          periods: {
            firstHalf: { homeAttacksToward: "decreasing-x" },
            secondHalf: { homeAttacksToward: "increasing-x" },
          },
        },
      ),
    ).toThrow(/Unsupported Opta periodId/);
  });

  it("drops penalty-shootout shots from the normalized output", () => {
    const shots = fromOpta.shots(
      [
        {
          id: 15,
          eventId: 15,
          typeId: 16,
          periodId: 5,
          timeMin: 121,
          timeSec: 0,
          contestantId: "home",
          outcome: 1,
          x: 76,
          y: 48,
          qualifier: [{ qualifierId: 213, value: "0.79" }],
        },
      ],
      {
        matchId: "m1",
        homeTeamId: "home",
        awayTeamId: "away",
        periods: {
          firstHalf: { homeAttacksToward: "decreasing-x" },
          secondHalf: { homeAttacksToward: "increasing-x" },
        },
      },
    );

    expect(shots).toEqual([]);
  });

  it("uses extra-time direction fields for extra-time shots", () => {
    const shots = fromOpta.shots(
      [
        {
          id: 13,
          eventId: 13,
          typeId: 13,
          periodId: 3,
          timeMin: 97,
          timeSec: 0,
          contestantId: "home",
          outcome: 0,
          x: 22,
          y: 35,
        },
      ],
      {
        matchId: "m1",
        homeTeamId: "home",
        awayTeamId: "away",
        periods: {
          firstHalf: { homeAttacksToward: "decreasing-x" },
          secondHalf: { homeAttacksToward: "increasing-x" },
          extraTimeFirstHalf: { homeAttacksToward: "increasing-x" },
          extraTimeSecondHalf: { homeAttacksToward: "decreasing-x" },
        },
      },
    );

    // Home attacks increasing-x in ET1 → no rotation, both axes preserved.
    expect(shots[0]).toMatchObject({
      x: 22,
      y: 35,
      period: 3,
    });
  });

  it("throws when an extra-time shot is missing extra-time direction context", () => {
    expect(() =>
      fromOpta.shots(
        [
          {
            id: 14,
            eventId: 14,
            typeId: 13,
            periodId: 4,
            timeMin: 108,
            timeSec: 0,
            contestantId: "away",
            outcome: 0,
            x: 34,
            y: 28,
          },
        ],
        {
          matchId: "m1",
          homeTeamId: "home",
          awayTeamId: "away",
          periods: {
            firstHalf: { homeAttacksToward: "decreasing-x" },
            secondHalf: { homeAttacksToward: "increasing-x" },
          },
        },
      ),
    ).toThrow(/extra-time shots/);
  });

  it("drops disallowed goal events from the shot output", () => {
    const shots = fromOpta.shots(
      [
        {
          id: 16,
          eventId: 16,
          typeId: 16,
          periodId: 1,
          timeMin: 32,
          timeSec: 0,
          contestantId: "home",
          outcome: 1,
          x: 91,
          y: 52,
          qualifier: [{ qualifierId: 8 }],
        },
      ],
      {
        matchId: "m1",
        homeTeamId: "home",
        awayTeamId: "away",
        periods: {
          firstHalf: { homeAttacksToward: "decreasing-x" },
          secondHalf: { homeAttacksToward: "increasing-x" },
        },
      },
    );

    expect(shots).toEqual([]);
  });

  it("treats malformed xG qualifiers as null and keeps provider provenance", () => {
    const shots = fromOpta.shots(
      [
        {
          id: 17,
          eventId: 17,
          typeId: 15,
          periodId: 1,
          timeMin: 25,
          timeSec: 0,
          contestantId: "home",
          playerId: "player-17",
          playerName: "Example Player",
          outcome: 1,
          x: 86,
          y: 38,
          qualifier: [
            { qualifierId: 20 },
            { qualifierId: 213, value: "not-a-number" },
            { qualifierId: 24 },
          ],
        },
      ],
      {
        matchId: "m1",
        homeTeamId: "home",
        awayTeamId: "away",
        periods: {
          firstHalf: { homeAttacksToward: "decreasing-x" },
          secondHalf: { homeAttacksToward: "increasing-x" },
        },
      },
    );

    expect(shots[0]).toMatchObject({
      kind: "shot",
      xg: null,
      provider: "opta",
      providerEventId: "17",
      sourceMeta: {
        typeId: 15,
        eventId: 17,
        outcome: 1,
      },
    });
  });
});

describe("fromOpta.events", () => {
  function buildMatchContext(
    homeTeamId: string,
    awayTeamId: string,
    matchId: string,
  ): MatchContext {
    return {
      matchId,
      homeTeamId,
      awayTeamId,
      periods: {
        firstHalf: { homeAttacksToward: "decreasing-x" },
        secondHalf: { homeAttacksToward: "increasing-x" },
      },
    };
  }

  it("includes own goals and disallowed goals in events output", () => {
    const context = buildMatchContext("home", "away", "m1");
    const rawEvents = [
      {
        id: 31,
        eventId: 31,
        typeId: 16,
        periodId: 1,
        timeMin: 30,
        timeSec: 0,
        contestantId: "home",
        outcome: 1,
        x: 3,
        y: 50,
        qualifier: [{ qualifierId: 28 }],
      },
      {
        id: 32,
        eventId: 32,
        typeId: 16,
        periodId: 1,
        timeMin: 32,
        timeSec: 0,
        contestantId: "home",
        outcome: 1,
        x: 91,
        y: 52,
        qualifier: [{ qualifierId: 8 }],
      },
    ];

    // events() is loss-aware — includes own goals and disallowed goals that
    // shots() drops.
    expect(fromOpta.shots(rawEvents, context)).toEqual([]);
    const events = fromOpta.events(rawEvents, context);
    expect(events.map((event) => event.providerEventId)).toEqual(["31", "32"]);
    expect(events[0]).toMatchObject({ kind: "shot", isOwnGoal: true });
  });
});
