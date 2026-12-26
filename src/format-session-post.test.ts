import { describe, expect, it } from "vitest";
import { formatSessionPost } from "./format-session-post.ts";
import { emraSpringSprintsRace1 } from "./fixtures/emra-spring-sprints.ts";
import type { SessionEntry, SessionResults, SessionType } from "./session-results.ts";

const sessionOf =
  (type: SessionType, name: string) =>
  (entries: SessionEntry[]): SessionResults => ({
    event: { name: "Test Event", track: "Test Track" },
    session: { name, type },
    entries,
  });

const race = sessionOf("race", "Race 1");
const qualifying = sessionOf("qualifying", "Saturday Qualifying");
const practice = sessionOf("practice", "Friday Practice");

const entry = (
  position: number,
  carNumber: string,
  name: string,
  details: Partial<SessionEntry> = {},
): SessionEntry => ({
  position,
  driver: { name, carNumber },
  class: "GT2",
  status: "classified",
  lapsCompleted: 12,
  ...details,
});

const descriptionOf = (results: SessionResults): string | undefined =>
  formatSessionPost(results)[0]?.embeds[0]?.description;

const codeBlock = (...lines: string[]): string =>
  ["```", ...lines, "```"].join("\n");

/**
 * A race field of the given Class sizes. Positions run in Class order, so the
 * first Class holds the top results. Car numbers are the overall positions,
 * which makes every entry identifiable in the output.
 */
const largeRace = (classSizes: Record<string, number>, nameFor = (position: number) => `Driver ${position}`) => {
  let position = 0;
  return race(
    Object.entries(classSizes).flatMap(([className, size]) =>
      Array.from({ length: size }, () => {
        position += 1;
        return entry(position, String(position), nameFor(position), {
          class: className,
          totalTimeMs: 750_000 + position * 1_000,
        });
      }),
    ),
  );
};

const descriptionsOf = (results: SessionResults): string[] =>
  formatSessionPost(results).map((message) => message.embeds[0]?.description ?? "");

/** Every car number shown across the descriptions, in order of appearance. */
const carNumbersIn = (descriptions: string[]): string[] =>
  descriptions.flatMap((description) => [...description.matchAll(/#(\d+)/g)].map((m) => m[1] ?? ""));

const DESCRIPTION_LIMIT = 4096;

describe("formatSessionPost", () => {
  it("posts one embed identifying the event, session and track", () => {
    const messages = formatSessionPost(emraSpringSprintsRace1);

    expect(messages).toHaveLength(1);
    const [embed, ...rest] = messages[0]?.embeds ?? [];

    expect(rest).toHaveLength(0);
    expect(embed?.title).toBe("EMRA Spring Sprints — Race 1");
    expect(embed?.footer?.text).toBe("Lime Rock Park");
  });

  it("lists finishers in finishing order as two-line rows in a monospace block", () => {
    const results = race([
      entry(2, "07", "Marcus Reyes", { totalTimeMs: 755_801 }),
      entry(1, "14", "Dana Whitfield", { totalTimeMs: 754_567 }),
    ]);

    expect(descriptionOf(results)).toBe(
      codeBlock(
        "Pos  Car  Driver",
        "     Class  Laps     Gap  Best",
        "  1  #14  Dana Whitfield",
        "     GT2      12       -",
        "  2  #07  Marcus Reyes",
        "     GT2      12  +1.234",
      ),
    );
  });

  it("shows drivers a lap or more down as a lap count, not a time", () => {
    const results = race([
      entry(1, "14", "Dana Whitfield", { totalTimeMs: 754_567 }),
      entry(2, "3", "Tom Okafor", { lapsCompleted: 11, totalTimeMs: 758_430 }),
      entry(3, "48", "Elena Sokolov", { lapsCompleted: 10, totalTimeMs: 760_112 }),
    ]);

    expect(descriptionOf(results)).toBe(
      codeBlock(
        "Pos  Car  Driver",
        "     Class  Laps      Gap  Best",
        "  1  #14  Dana Whitfield",
        "     GT2      12        -",
        "  2  #3   Tom Okafor",
        "     GT2      11   +1 lap",
        "  3  #48  Elena Sokolov",
        "     GT2      10  +2 laps",
      ),
    );
  });

  it("formats lap times as M:SS.mmm, and as SS.mmm under a minute", () => {
    const results = race([
      entry(1, "1", "Sub Minute", { totalTimeMs: 600_000, bestLapMs: 59_999 }),
      entry(2, "2", "One Minute", { totalTimeMs: 662_345, bestLapMs: 60_000 }),
      entry(3, "3", "Ten Minutes", { totalTimeMs: 700_000, bestLapMs: 602_345 }),
    ]);

    const description = descriptionOf(results);

    expect(description).toContain("59.999");
    expect(description).toContain("1:00.000");
    expect(description).toContain("10:02.345");
    // Gaps share the format: 62.345s behind the leader.
    expect(description).toContain("+1:02.345");
  });

  it("marks the session's best lap, whoever set it", () => {
    const results = race([
      entry(1, "14", "Dana Whitfield", { totalTimeMs: 754_567, bestLapMs: 61_902 }),
      entry(2, "07", "Marcus Reyes", { totalTimeMs: 755_801, bestLapMs: 61_876 }),
    ]);

    expect(descriptionOf(results)).toBe(
      [
        codeBlock(
          "Pos  Car  Driver",
          "     Class  Laps     Gap      Best",
          "  1  #14  Dana Whitfield",
          "     GT2      12       -  1:01.902",
          "  2  #07  Marcus Reyes",
          "     GT2      12  +1.234  1:01.876 ★",
        ),
        "★ Fastest lap",
      ].join("\n"),
    );
  });

  it("lists DNF, DNS and DQ entries after the classified finishers, with their status", () => {
    const results = race([
      entry(5, "3", "Tom Okafor", { status: "DNS", lapsCompleted: 0 }),
      entry(2, "07", "Marcus Reyes", { status: "DQ", totalTimeMs: 755_801 }),
      entry(4, "21", "Chris Bellweather", {
        status: "DNF",
        lapsCompleted: 7,
        totalTimeMs: 528_904,
      }),
      entry(3, "92", "Priya Raman", { totalTimeMs: 770_245 }),
      entry(1, "14", "Dana Whitfield", { totalTimeMs: 754_567 }),
    ]);

    expect(descriptionOf(results)).toBe(
      codeBlock(
        "Pos  Car  Driver",
        "     Class  Laps      Gap  Best",
        "  1  #14  Dana Whitfield",
        "     GT2      12        -",
        "  3  #92  Priya Raman",
        "     GT2      12  +15.678",
        " DQ  #07  Marcus Reyes",
        "     GT2      12",
        "DNF  #21  Chris Bellweather",
        "     GT2       7",
        "DNS  #3   Tom Okafor",
        "     GT2       0",
      ),
    );
  });

  it("keeps driver names from breaking out of the monospace block", () => {
    const results = race([
      entry(1, "9", "Max ```Danger``` Moore", { totalTimeMs: 754_567 }),
      entry(2, "10", "Jo_Ann *Speedy* Lee", { totalTimeMs: 755_801 }),
      entry(3, "11", "Ann\nMarie Ford", { totalTimeMs: 756_000 }),
    ]);

    const description = descriptionOf(results) ?? "";

    // Only the block's own fences: a name cannot close it early.
    expect(description.match(/```/g)).toHaveLength(2);
    expect(description).toContain("#9   Max ˋˋˋDangerˋˋˋ Moore");
    // Markdown does not render inside a code block, so it shows as typed.
    expect(description).toContain("#10  Jo_Ann *Speedy* Lee");
    // A line break in a name would split the row.
    expect(description).toContain("#11  Ann Marie Ford");
  });

  it("shortens an implausibly long driver name visibly, rather than dropping the entry", () => {
    const name = "Bartholomew Maximilian Featherstonehaugh-Cholmondeley III";
    const results = race([entry(1, "14", name, { totalTimeMs: 754_567 })]);

    expect(descriptionOf(results)).toContain(
      "#14  Bartholomew Maximilian Featherstonehaugh-Cholmo…\n",
    );
  });

  it("renders a one-entry session with its sole finisher as leader", () => {
    const results = race([entry(1, "14", "Dana Whitfield", { totalTimeMs: 754_567 })]);

    expect(descriptionOf(results)).toBe(
      codeBlock(
        "Pos  Car  Driver",
        "     Class  Laps  Gap  Best",
        "  1  #14  Dana Whitfield",
        "     GT2      12    -",
      ),
    );
  });

  it("says plainly that a zero-entry session has no results", () => {
    const [message, ...rest] = formatSessionPost(race([]));

    expect(rest).toHaveLength(0);
    expect(message?.embeds[0]?.title).toBe("Test Event — Race 1");
    expect(message?.embeds[0]?.description).toBe("No results were recorded for this session.");
  });

  it("orders qualifying by best lap and shows the gap to pole", () => {
    const results = qualifying([
      entry(1, "14", "Dana Whitfield", { bestLapMs: 61_902 }),
      entry(2, "07", "Marcus Reyes", { bestLapMs: 62_118 }),
      entry(3, "92", "Priya Raman", { bestLapMs: 61_876 }),
    ]);

    expect(descriptionOf(results)).toBe(
      codeBlock(
        "Pos  Car  Driver",
        "     Class      Best     Gap",
        "  1  #92  Priya Raman",
        "     GT2    1:01.876       -",
        "  2  #14  Dana Whitfield",
        "     GT2    1:01.902  +0.026",
        "  3  #07  Marcus Reyes",
        "     GT2    1:02.118  +0.242",
      ),
    );
  });

  it("orders practice by best lap and shows each driver's lap count", () => {
    const results = practice([
      entry(1, "14", "Dana Whitfield", { lapsCompleted: 21, bestLapMs: 61_902 }),
      entry(2, "92", "Priya Raman", { lapsCompleted: 18, bestLapMs: 61_876 }),
      entry(3, "48", "Elena Sokolov", { lapsCompleted: 9, bestLapMs: 74_350 }),
    ]);

    expect(descriptionOf(results)).toBe(
      codeBlock(
        "Pos  Car  Driver",
        "     Class  Laps      Best",
        "  1  #92  Priya Raman",
        "     GT2      18  1:01.876",
        "  2  #14  Dana Whitfield",
        "     GT2      21  1:01.902",
        "  3  #48  Elena Sokolov",
        "     GT2       9  1:14.350",
      ),
    );
  });

  it("falls back to the practice layout for a session type it does not recognize", () => {
    // The type system allows only known types, but DriverLink's data is mapped
    // at runtime, and an unexpected value must not crash the post.
    const testDay = sessionOf("test-day" as SessionType, "Test Day");
    const results = testDay([
      entry(1, "14", "Dana Whitfield", { lapsCompleted: 21, bestLapMs: 61_902 }),
      entry(2, "92", "Priya Raman", { lapsCompleted: 18, bestLapMs: 61_876 }),
    ]);

    expect(descriptionOf(results)).toBe(
      codeBlock(
        "Pos  Car  Driver",
        "     Class  Laps      Best",
        "  1  #92  Priya Raman",
        "     GT2      18  1:01.876",
        "  2  #14  Dana Whitfield",
        "     GT2      21  1:01.902",
      ),
    );
  });

  it("ranks only timed, eligible entries in qualifying, listing the rest after", () => {
    const results = qualifying([
      entry(1, "14", "Dana Whitfield", { bestLapMs: 61_902 }),
      // Fastest on the clock, but disqualified: it must not take pole.
      entry(2, "07", "Marcus Reyes", { status: "DQ", bestLapMs: 61_500 }),
      entry(3, "92", "Priya Raman", { bestLapMs: 61_876 }),
      entry(4, "21", "Chris Bellweather"),
      entry(5, "3", "Tom Okafor", { status: "DNS", lapsCompleted: 0 }),
    ]);

    expect(descriptionOf(results)).toBe(
      codeBlock(
        "Pos  Car  Driver",
        "     Class      Best     Gap",
        "  1  #92  Priya Raman",
        "     GT2    1:01.876       -",
        "  2  #14  Dana Whitfield",
        "     GT2    1:01.902  +0.026",
        " DQ  #07  Marcus Reyes",
        "     GT2    1:01.500",
        "     #21  Chris Bellweather",
        "     GT2",
        "DNS  #3   Tom Okafor",
        "     GT2",
      ),
    );
  });

  describe("a multi-Class Run Group", () => {
    it("renders one section per Class, with Class and overall positions and gaps to the Class leader", () => {
      const results = race([
        entry(4, "3", "Tom Okafor", {
          class: "GT3",
          lapsCompleted: 11,
          totalTimeMs: 758_430,
          bestLapMs: 63_540,
        }),
        entry(2, "07", "Marcus Reyes", { totalTimeMs: 755_801, bestLapMs: 62_118 }),
        entry(3, "92", "Priya Raman", { class: "GT3", totalTimeMs: 770_245, bestLapMs: 61_876 }),
        entry(1, "14", "Dana Whitfield", { totalTimeMs: 754_567, bestLapMs: 61_902 }),
      ]);

      expect(descriptionOf(results)).toBe(
        [
          "**GT2**",
          codeBlock(
            "Pos  Car  Driver",
            "     Ovr  Laps     Gap      Best",
            "  1  #14  Dana Whitfield",
            "       1    12       -  1:01.902",
            "  2  #07  Marcus Reyes",
            "       2    12  +1.234  1:02.118",
          ),
          "**GT3**",
          codeBlock(
            "Pos  Car  Driver",
            "     Ovr  Laps     Gap      Best",
            "  1  #92  Priya Raman",
            "       3    12       -  1:01.876 ★",
            "  2  #3   Tom Okafor",
            "       4    11  +1 lap  1:03.540",
          ),
          "★ Fastest lap",
        ].join("\n"),
      );
    });

    it("lists non-finishers within their own Class, and renders a Class with one entry", () => {
      const results = race([
        entry(4, "3", "Tom Okafor", { class: "GT3", status: "DNS", lapsCompleted: 0 }),
        entry(3, "07", "Marcus Reyes", { status: "DNF", lapsCompleted: 7, totalTimeMs: 528_904 }),
        entry(2, "48", "Elena Sokolov", { class: "SM", totalTimeMs: 760_112 }),
        entry(1, "14", "Dana Whitfield", { totalTimeMs: 754_567 }),
      ]);

      expect(descriptionOf(results)).toBe(
        [
          "**GT2**",
          codeBlock(
            "Pos  Car  Driver",
            "     Ovr  Laps  Gap  Best",
            "  1  #14  Dana Whitfield",
            "       1    12    -",
            "DNF  #07  Marcus Reyes",
            "             7",
          ),
          "**SM**",
          codeBlock(
            "Pos  Car  Driver",
            "     Ovr  Laps  Gap  Best",
            "  1  #48  Elena Sokolov",
            "       2    12    -",
          ),
          "**GT3**",
          codeBlock(
            "Pos  Car  Driver",
            "     Ovr  Laps  Gap  Best",
            "DNS  #3   Tom Okafor",
            "             0",
          ),
        ].join("\n"),
      );
    });

    it("splits qualifying too, with the gap to each Class's pole", () => {
      const results = qualifying([
        entry(1, "14", "Dana Whitfield", { bestLapMs: 61_902 }),
        entry(2, "07", "Marcus Reyes", { bestLapMs: 62_118 }),
        entry(3, "92", "Priya Raman", { class: "GT3", bestLapMs: 61_876 }),
        entry(4, "3", "Tom Okafor", { class: "GT3", bestLapMs: 63_540 }),
      ]);

      expect(descriptionOf(results)).toBe(
        [
          "**GT3**",
          codeBlock(
            "Pos  Car  Driver",
            "     Ovr      Best     Gap",
            "  1  #92  Priya Raman",
            "       1  1:01.876       -",
            "  2  #3   Tom Okafor",
            "       4  1:03.540  +1.664",
          ),
          "**GT2**",
          codeBlock(
            "Pos  Car  Driver",
            "     Ovr      Best     Gap",
            "  1  #14  Dana Whitfield",
            "       2  1:01.902       -",
            "  2  #07  Marcus Reyes",
            "       3  1:02.118  +0.216",
          ),
        ].join("\n"),
      );
    });

    it("renders the same Session identically whatever order its entries arrive in", () => {
      // Dana and Priya tie on best lap, in different Classes. The tie must not
      // be broken by arrival order, or the Class order would flip between posts.
      const dana = entry(1, "14", "Dana Whitfield", { bestLapMs: 61_902 });
      const priya = entry(2, "92", "Priya Raman", { class: "GT3", bestLapMs: 61_902 });
      const marcus = entry(3, "07", "Marcus Reyes", { bestLapMs: 62_118 });

      const renderings = [
        [dana, priya, marcus],
        [priya, marcus, dana],
        [marcus, priya, dana],
      ].map((entries) => descriptionOf(qualifying(entries)));

      expect(new Set(renderings).size).toBe(1);
      // The timing system's order breaks the tie: Dana, and so GT2, leads.
      expect(renderings[0]?.startsWith("**GT2**")).toBe(true);
    });

    it("escapes markdown in Class names, which sit outside the monospace block", () => {
      const results = race([
        entry(1, "14", "Dana Whitfield", { class: "Super_Touring*", totalTimeMs: 754_567 }),
        entry(2, "92", "Priya Raman", { class: "GT3", totalTimeMs: 770_245 }),
      ]);

      expect(descriptionOf(results)).toContain("**Super\\_Touring\\***\n```");
    });
  });

  describe("a field too large for one message", () => {
    it("splits at Class boundaries across messages, with every entry exactly once", () => {
      const results = largeRace({ GT2: 40, GT3: 40, SM: 40 });
      const messages = formatSessionPost(results);
      const descriptions = descriptionsOf(results);

      expect(messages.length).toBeGreaterThan(1);
      for (const description of descriptions) {
        expect(description.length).toBeLessThanOrEqual(DESCRIPTION_LIMIT);
      }

      // Each Class sits whole in one message, and Classes keep their order.
      const headingsPerMessage = descriptions.map((d) => d.match(/^\*\*.+\*\*$/gm) ?? []);
      expect(headingsPerMessage.flat()).toEqual(["**GT2**", "**GT3**", "**SM**"]);

      const expected = Array.from({ length: 120 }, (_, i) => String(i + 1));
      expect(carNumbersIn(descriptions)).toEqual(expected);

      // Each part says where it sits in the sequence.
      expect(messages.map((message) => message.embeds[0]?.title)).toEqual(
        messages.map((_, i) => `Test Event — Race 1 (${i + 1}/${messages.length})`),
      );
    });

    it("continues a single Class too large for one message into the next, dropping no one", () => {
      const results = largeRace({ GT2: 150, SM: 5 });
      const descriptions = descriptionsOf(results);

      for (const description of descriptions) {
        expect(description.length).toBeLessThanOrEqual(DESCRIPTION_LIMIT);
      }
      expect(carNumbersIn(descriptions)).toEqual(
        Array.from({ length: 155 }, (_, i) => String(i + 1)),
      );

      const headings = descriptions.flatMap((d) => d.match(/^\*\*.+\*\*$/gm) ?? []);
      expect(headings[0]).toBe("**GT2**");
      expect(headings.at(-1)).toBe("**SM**");
      expect(headings.slice(1, -1).length).toBeGreaterThan(0);
      expect(new Set(headings.slice(1, -1))).toEqual(new Set(["**GT2 (continued)**"]));
    });

    it("continues a single-Class field across messages, each part with its column headers", () => {
      const descriptions = descriptionsOf(largeRace({ GT2: 150 }));

      expect(descriptions.length).toBeGreaterThan(1);
      for (const description of descriptions) {
        expect(description.length).toBeLessThanOrEqual(DESCRIPTION_LIMIT);
        expect(description).toMatch(/^```\nPos {2}Car +Driver\n/);
      }
      expect(carNumbersIn(descriptions)).toEqual(
        Array.from({ length: 150 }, (_, i) => String(i + 1)),
      );
    });

    it("stays within every Discord limit and keeps every entry, across field sizes", () => {
      const violations: string[] = [];

      for (const size of [0, 1, 2, 5, 10, 25, 40, 60, 90, 150, 250]) {
        for (const classCount of [1, 2, 3, 7]) {
          for (const nameLength of [10, 60, 5_000]) {
            const longText = (length: number) => "x".repeat(length);
            const classSizes: Record<string, number> = {};
            for (let i = 0; i < size; i++) {
              const className = `Class ${i % classCount} ${longText(nameLength > 100 ? 300 : 0)}`;
              classSizes[className] = (classSizes[className] ?? 0) + 1;
            }
            const results = largeRace(classSizes, (position) => `Driver ${position} ${longText(nameLength)}`);
            results.event = {
              name: nameLength > 100 ? longText(300) : "Test Event",
              track: nameLength > 100 ? longText(3_000) : "Test Track",
            };

            const messages = formatSessionPost(results);
            const where = `size ${size}, ${classCount} classes, names ${nameLength}`;

            if (messages.length === 0) violations.push(`${where}: no message`);
            for (const [m, message] of messages.entries()) {
              if (message.embeds.length > 10) violations.push(`${where}, message ${m}: >10 embeds`);
              for (const embed of message.embeds) {
                const title = embed.title.length;
                const description = embed.description?.length ?? 0;
                const footer = embed.footer?.text.length ?? 0;
                if (title > 256) violations.push(`${where}, message ${m}: title ${title}`);
                if (description > 4096) violations.push(`${where}, message ${m}: description ${description}`);
                if (footer > 2048) violations.push(`${where}, message ${m}: footer ${footer}`);
                if (title + description + footer > 6000) {
                  violations.push(`${where}, message ${m}: total ${title + description + footer}`);
                }
              }
            }

            const shown = carNumbersIn(messages.map((message) => message.embeds[0]?.description ?? ""));
            const expected = Array.from({ length: size }, (_, i) => String(i + 1));
            if (shown.toSorted().join() !== expected.toSorted().join()) {
              violations.push(`${where}: entries shown ${shown.length} of ${size}`);
            }
          }
        }
      }

      expect(violations).toEqual([]);
    });
  });
});

