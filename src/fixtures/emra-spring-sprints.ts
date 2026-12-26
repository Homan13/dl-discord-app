import type { SessionEntry, SessionResults, SessionType } from "../session-results.ts";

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

const FIRST_NAMES = [
  "Dana", "Marcus", "Priya", "Tom", "Elena", "Chris", "Aisha", "Jonas", "Mei", "Rafael",
  "Hannah", "Kofi", "Sofia", "Liam", "Yuki", "Mateo", "Grace", "Viktor", "Nadia", "Owen",
];
const LAST_NAMES = [
  "Whitfield", "Reyes", "Raman", "Okafor", "Sokolov", "Bellweather", "Haddad", "Lindqvist",
  "Takahashi", "Moreau", "Brennan", "Mensah", "Castellanos", "Novak", "Fitzgerald", "Iyer",
  "Kowalczyk", "Abernathy", "Delacroix", "Oyelaran", "Vandermeer",
];

/**
 * A deliberately oversized field, for seeing split posts in a real channel.
 * 150 cars in three Classes: SM alone is too large for one message, so it
 * shows a Class continuing into the next message as well as Class-boundary
 * splits. Built deterministically, so every post of it is identical.
 */
const largeFieldEntries = (): SessionEntry[] => {
  const classes = [
    { name: "GT2", size: 40, lapMs: 62_000 },
    { name: "GT3", size: 40, lapMs: 64_500 },
    { name: "SM", size: 70, lapMs: 74_000 },
  ];
  const raceLaps = 12;
  const entries: SessionEntry[] = [];
  let position = 0;

  for (const [c, { name: className, size, lapMs }] of classes.entries()) {
    for (let i = 0; i < size; i++) {
      position += 1;
      const n = position - 1;
      // Spread the field out: the back of the slower Classes goes laps down.
      const lapsDown = Math.floor((i * (c + 1)) / 25);
      const lapsCompleted = raceLaps - lapsDown;
      const bestLapMs = lapMs + i * 137 + ((n * 7919) % 400);
      const isDnf = i > 0 && i % 23 === 0;

      entries.push({
        position,
        driver: {
          name: `${FIRST_NAMES[n % FIRST_NAMES.length]} ${LAST_NAMES[(n * 7) % LAST_NAMES.length]}`,
          carNumber: String(position + 100),
        },
        class: className,
        status: isDnf ? "DNF" : "classified",
        lapsCompleted: isDnf ? Math.max(1, lapsCompleted - 5) : lapsCompleted,
        totalTimeMs: lapsCompleted * (bestLapMs + 1_500) + i * 250,
        bestLapMs,
      });
    }
  }
  return entries;
};

/** The large field, presented as each session type. */
export const largeFieldByType: Record<SessionType, SessionResults> = Object.fromEntries(
  (Object.entries(emraSpringSprintsByType) as [SessionType, SessionResults][]).map(
    ([type, results]) => [type, { ...results, entries: largeFieldEntries() }],
  ),
) as Record<SessionType, SessionResults>;
