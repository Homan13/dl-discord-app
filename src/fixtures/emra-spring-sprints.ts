import type { SessionResults } from "../session-results.ts";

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
    { position: 3, driver: { name: "Priya Raman", carNumber: "92" } },
    { position: 1, driver: { name: "Dana Whitfield", carNumber: "14" } },
    { position: 5, driver: { name: "Elena Sokolov", carNumber: "48" } },
    { position: 2, driver: { name: "Marcus Reyes", carNumber: "07" } },
    { position: 6, driver: { name: "Chris Bellweather", carNumber: "21" } },
    { position: 4, driver: { name: "Tom Okafor", carNumber: "3" } },
  ],
};
