/**
 * Shared test data for the Opta lineup / formation adapters.
 *
 * The typeId 34 lineup events and the squad list come from the public
 * Stats Perform (Hamburger SV vs Sandhausen) fixtures that originate in
 * kloppy's test data:
 *
 *   - MA3 `liveData.event[]` carries the Opta-style typeId 34 lineup events
 *     (qualifiers 30, 44, 59, 130, 131, 194, 197, 227).
 *   - MA1 `liveData.lineUp[]` carries the players for each lineup, which are
 *     reshaped here into the Opta `squads.json` shape.
 */
import type {
  RawOptaLineupEvent,
  RawOptaLineupPair,
  RawOptaSquadsFile,
} from "../../src/opta/index.js";

import ma1Fixture from "../fixtures/statsperform/raw-match-lineups-hamburg-vs-sandhausen-ma1.json";
import ma3Fixture from "../fixtures/statsperform/raw-match-events-hamburg-vs-sandhausen-ma3.json";

export const MATCH_ID = ma3Fixture.matchInfo.id;

const contestants = ma3Fixture.matchInfo.contestant;
const homeContestant = contestants.find((c) => c.position === "home");
const awayContestant = contestants.find((c) => c.position === "away");
if (homeContestant == null || awayContestant == null) {
  throw new Error("Stats Perform MA3 fixture is missing a home or away contestant.");
}

export const HOME_TEAM_ID = homeContestant.id;
export const AWAY_TEAM_ID = awayContestant.id;
export const HOME_TEAM_NAME = homeContestant.name;
export const AWAY_TEAM_NAME = awayContestant.name;

function lineupEventFor(teamId: string): RawOptaLineupEvent {
  const event = ma3Fixture.liveData.event.find(
    (e) => e.typeId === 34 && e.contestantId === teamId,
  );
  if (event == null) {
    throw new Error(`No typeId 34 lineup event for ${teamId} in the MA3 fixture.`);
  }
  return event;
}

export const homeLineupEvent = lineupEventFor(HOME_TEAM_ID);
export const awayLineupEvent = lineupEventFor(AWAY_TEAM_ID);

export const lineupPair: RawOptaLineupPair = {
  home: homeLineupEvent,
  away: awayLineupEvent,
};

/** Both squads in the Opta `squads.json` shape, built from the MA1 lineUp. */
export const squadsFile: RawOptaSquadsFile = {
  squad: contestants.map((contestant) => {
    const lineUp = ma1Fixture.liveData.lineUp.find(
      (entry) => entry.contestantId === contestant.id,
    );
    return {
      contestantId: contestant.id,
      contestantName: contestant.name,
      contestantCode: contestant.code,
      person: (lineUp?.player ?? []).map((player) => ({
        id: player.playerId,
        firstName: player.firstName,
        lastName: player.lastName,
        matchName: player.matchName,
        type: "player",
        shirtNumber: player.shirtNumber,
      })),
    };
  }),
};
