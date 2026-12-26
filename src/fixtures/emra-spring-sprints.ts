import type { SessionResults, SessionType } from "../session-results.ts";

/**
 * A hardcoded Session used by the development slash command and by tests,
 * standing in for DriverLink until the adapter lands (ticket 07).
 *
 * Shaped after a grassroots club race weekend.
 */
export const emraSpringSprintsRace1: SessionResults = {
  event: {
    name: "EMRA Spring Sprints",
    track: "Lime Rock Park",
  },
  session: {
    name: "Race 1",
    type: "race",
  },
  // Deliberately not in finishing order: a timing export arrives however it
  // arrives, and ordering the post is the formatter's responsibility.
  entries: [
    {
      position: 3,
      driver: { name: "Priya Raman", carNumber: "92" },
      class: "GT3",
      status: "classified",
      lapsCompleted: 12,
      totalTimeMs: 770_245,
      // The session's best lap, set from third: fastest lap and the win are
      // not the same thing, and the post has to show both.
      bestLapMs: 61_876,
    },
    {
      position: 1,
      driver: { name: "Dana Whitfield", carNumber: "14" },
      class: "GT2",
      status: "classified",
      lapsCompleted: 12,
      totalTimeMs: 754_567,
      bestLapMs: 61_902,
    },
    {
      position: 5,
      driver: { name: "Elena Sokolov", carNumber: "48" },
      class: "SM",
      status: "classified",
      lapsCompleted: 10,
      totalTimeMs: 760_112,
      bestLapMs: 74_350,
    },
    {
      position: 2,
      driver: { name: "Marcus Reyes", carNumber: "07" },
      class: "GT2",
      status: "classified",
      lapsCompleted: 12,
      totalTimeMs: 755_801,
      bestLapMs: 62_118,
    },
    {
      position: 6,
      driver: { name: "Chris Bellweather", carNumber: "21" },
      class: "SM",
      status: "DNF",
      lapsCompleted: 7,
      totalTimeMs: 528_904,
      bestLapMs: 73_998,
    },
    {
      position: 4,
      driver: { name: "Tom Okafor", carNumber: "3" },
      class: "GT3",
      status: "classified",
      lapsCompleted: 11,
      totalTimeMs: 758_430,
      bestLapMs: 63_540,
    },
  ],
};

/**
 * The same field presented as each session type, so `/post-fixture type:`
 * can show every layout in a real channel.
 */
export const emraSpringSprintsByType: Record<SessionType, SessionResults> = {
  race: emraSpringSprintsRace1,
  qualifying: {
    ...emraSpringSprintsRace1,
    session: { name: "Saturday Qualifying", type: "qualifying" },
  },
  practice: {
    ...emraSpringSprintsRace1,
    session: { name: "Friday Practice", type: "practice" },
  },
};
