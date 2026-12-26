import { Client, Events, GatewayIntentBits } from "discord.js";
import { postFixtureCommand } from "./commands.ts";
import { requireEnv } from "./env.ts";
import { formatSessionPost } from "./format-session-post.ts";
import { emraSpringSprintsByType } from "./fixtures/emra-spring-sprints.ts";
import type { SessionType } from "./session-results.ts";

const token = requireEnv("DISCORD_BOT_TOKEN");

// Slash commands arrive over the gateway without needing message content or
// member intents, so the bot asks for nothing it does not use.
const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once(Events.ClientReady, (ready) => {
  console.log(`Signed in as ${ready.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== postFixtureCommand.name) return;

  // The option's choices are exactly the session types, so the cast holds.
  const type = (interaction.options.getString("type") ?? "race") as SessionType;
  const message = formatSessionPost(emraSpringSprintsByType[type]);

  try {
    await interaction.reply({ embeds: message.embeds });
  } catch (error) {
    // Ticket 11 replaces this with real failure handling. For now, failing to
    // post must not take the process down.
    console.error("Failed to reply to interaction", error);
  }
});

await client.login(token);
