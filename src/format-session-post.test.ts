import { describe, expect, it } from "vitest";
import { formatSessionPost } from "./format-session-post.ts";
import { emraSpringSprintsRace1 } from "./fixtures/emra-spring-sprints.ts";

describe("formatSessionPost", () => {
  it("posts an embed identifying the event, session and track", () => {
    const message = formatSessionPost(emraSpringSprintsRace1);

    const [embed, ...rest] = message.embeds;

    expect(rest).toHaveLength(0);
    expect(embed?.title).toBe("EMRA Spring Sprints — Race 1");
    expect(embed?.footer?.text).toBe("Lime Rock Park");
  });

  it("lists entries in finishing order, whatever order they arrived in", () => {
    const message = formatSessionPost(emraSpringSprintsRace1);

    expect(message.embeds[0]?.description).toBe(
      [
        "1. #14 Dana Whitfield",
        "2. #07 Marcus Reyes",
        "3. #92 Priya Raman",
        "4. #3 Tom Okafor",
        "5. #48 Elena Sokolov",
        "6. #21 Chris Bellweather",
      ].join("\n"),
    );
  });
});
