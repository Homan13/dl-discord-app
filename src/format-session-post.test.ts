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
  formatSessionPost(results).embeds[0]?.description;

const codeBlock = (...lines: string[]): string =>
  ["```", ...lines, "```"].join("\n");

describe("formatSessionPost", () => {
  it("posts an embed identifying the event, session and track", () => {
    const message = formatSessionPost(emraSpringSprintsRace1);

    const [embed, ...rest] = message.embeds;

    expect(rest).toHaveLength(0);
    expect(embed?.title).toBe("EMRA Spring Sprints — Race 1");
    expect(embed?.footer?.text).toBe("Lime Rock Park");
  });

  it("lists finishers in finishing order as two-line rows in a monospace block", () => {
    const results = race([
      entry(2, "07", "Marcus Reyes", { class: "ST", totalTimeMs: 755_801 }),
      entry(1, "14", "Dana Whitfield", { totalTimeMs: 754_567 }),
    ]);

    expect(descriptionOf(results)).toBe(
      codeBlock(
        "Pos  Car  Driver",
        "     Class  Laps     Gap  Best",
        "  1  #14  Dana Whitfield",
        "     GT2      12       -",
        "  2  #07  Marcus Reyes",
        "     ST       12  +1.234",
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
        class: "SM",
        status: "DNF",
        lapsCompleted: 7,
        totalTimeMs: 528_904,
      }),
      entry(3, "92", "Priya Raman", { class: "GT3", totalTimeMs: 770_245 }),
      entry(1, "14", "Dana Whitfield", { totalTimeMs: 754_567 }),
    ]);

    expect(descriptionOf(results)).toBe(
      codeBlock(
        "Pos  Car  Driver",
        "     Class  Laps      Gap  Best",
        "  1  #14  Dana Whitfield",
        "     GT2      12        -",
        "  3  #92  Priya Raman",
        "     GT3      12  +15.678",
        " DQ  #07  Marcus Reyes",
        "     GT2      12",
        "DNF  #21  Chris Bellweather",
        "     SM        7",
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
    const message = formatSessionPost(race([]));

    expect(message.embeds[0]?.title).toBe("Test Event — Race 1");
    expect(message.embeds[0]?.description).toBe("No results were recorded for this session.");
  });

  it("orders qualifying by best lap and shows the gap to pole", () => {
    const results = qualifying([
      entry(1, "14", "Dana Whitfield", { bestLapMs: 61_902 }),
      entry(2, "07", "Marcus Reyes", { bestLapMs: 62_118 }),
      entry(3, "92", "Priya Raman", { class: "GT3", bestLapMs: 61_876 }),
    ]);

    expect(descriptionOf(results)).toBe(
      codeBlock(
        "Pos  Car  Driver",
        "     Class      Best     Gap",
        "  1  #92  Priya Raman",
        "     GT3    1:01.876       -",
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
      entry(2, "92", "Priya Raman", { class: "GT3", lapsCompleted: 18, bestLapMs: 61_876 }),
      entry(3, "48", "Elena Sokolov", { class: "SM", lapsCompleted: 9, bestLapMs: 74_350 }),
    ]);

    expect(descriptionOf(results)).toBe(
      codeBlock(
        "Pos  Car  Driver",
        "     Class  Laps      Best",
        "  1  #92  Priya Raman",
        "     GT3      18  1:01.876",
        "  2  #14  Dana Whitfield",
        "     GT2      21  1:01.902",
        "  3  #48  Elena Sokolov",
        "     SM        9  1:14.350",
      ),
    );
  });

  it("falls back to the practice layout for a session type it does not recognize", () => {
    // The type system allows only known types, but DriverLink's data is mapped
    // at runtime, and an unexpected value must not crash the post.
    const testDay = sessionOf("test-day" as SessionType, "Test Day");
    const results = testDay([
      entry(1, "14", "Dana Whitfield", { lapsCompleted: 21, bestLapMs: 61_902 }),
      entry(2, "92", "Priya Raman", { class: "GT3", lapsCompleted: 18, bestLapMs: 61_876 }),
    ]);

    expect(descriptionOf(results)).toBe(
      codeBlock(
        "Pos  Car  Driver",
        "     Class  Laps      Best",
        "  1  #92  Priya Raman",
        "     GT3      18  1:01.876",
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
      entry(3, "92", "Priya Raman", { class: "GT3", bestLapMs: 61_876 }),
      entry(4, "21", "Chris Bellweather", { class: "SM" }),
      entry(5, "3", "Tom Okafor", { status: "DNS", lapsCompleted: 0 }),
    ]);

    expect(descriptionOf(results)).toBe(
      codeBlock(
        "Pos  Car  Driver",
        "     Class      Best     Gap",
        "  1  #92  Priya Raman",
        "     GT3    1:01.876       -",
        "  2  #14  Dana Whitfield",
        "     GT2    1:01.902  +0.026",
        " DQ  #07  Marcus Reyes",
        "     GT2    1:01.500",
        "     #21  Chris Bellweather",
        "     SM",
        "DNS  #3   Tom Okafor",
        "     GT2",
      ),
    );
  });
});
