import { SlashCommandBuilder } from "discord.js";

/**
 * A development-only command that posts a hardcoded fixture Session.
 * It exists to prove the pipeline end to end before DriverLink is wired in
 * (ticket 07), and should be removed or gated once real sessions flow.
 */
export const postFixtureCommand = new SlashCommandBuilder()
  .setName("post-fixture")
  .setDescription("Post a hardcoded example session's results (development only)")
  .addStringOption((option) =>
    option
      .setName("type")
      .setDescription("Which session type to present the example as (default: race)")
      .addChoices(
        { name: "race", value: "race" },
        { name: "qualifying", value: "qualifying" },
        { name: "practice", value: "practice" },
      ),
  );

export const commands = [postFixtureCommand];
