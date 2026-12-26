import type { SessionEntry, SessionResults } from "./session-results.ts";

/**
 * The seam.
 *
 * A finalized Session in, a Discord message payload out. Pure: no I/O, no
 * state, no knowledge of DriverLink or of discord.js's client. Everything a
 * reader of the post actually sees is decided here, which is what makes the
 * formatting rules testable without a network.
 */

export interface DiscordEmbedFooter {
  text: string;
}

export interface DiscordEmbed {
  title: string;
  description?: string;
  footer?: DiscordEmbedFooter;
}

export interface DiscordMessage {
  embeds: DiscordEmbed[];
}

const formatEntry = (entry: SessionEntry): string =>
  `${entry.position}. #${entry.driver.carNumber} ${entry.driver.name}`;

export const formatSessionPost = (results: SessionResults): DiscordMessage => {
  const { event, session, entries } = results;

  // toSorted, not sort: the caller's entries are not ours to reorder.
  const finishingOrder = entries.toSorted((a, b) => a.position - b.position);

  return {
    embeds: [
      {
        title: `${event.name} — ${session.name}`,
        description: finishingOrder.map(formatEntry).join("\n"),
        footer: { text: event.track },
      },
    ],
  };
};
