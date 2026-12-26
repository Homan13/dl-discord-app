import { REST, Routes } from "discord.js";
import { commands } from "./commands.ts";
import { requireEnv } from "./env.ts";

/**
 * Registers slash commands with Discord. Run this once after changing a
 * command definition - the bot process itself does not register anything.
 *
 * Set DISCORD_DEV_GUILD_ID to register to a single guild: guild commands
 * appear immediately, global commands can take up to an hour to propagate.
 */
const token = requireEnv("DISCORD_BOT_TOKEN");
const applicationId = requireEnv("DISCORD_APPLICATION_ID");
const devGuildId = process.env["DISCORD_DEV_GUILD_ID"];

const rest = new REST().setToken(token);

const route = devGuildId
  ? Routes.applicationGuildCommands(applicationId, devGuildId)
  : Routes.applicationCommands(applicationId);

await rest.put(route, { body: commands.map((command) => command.toJSON()) });

console.log(
  devGuildId
    ? `Registered ${commands.length} command(s) to guild ${devGuildId}.`
    : `Registered ${commands.length} command(s) globally (may take up to an hour).`,
);
