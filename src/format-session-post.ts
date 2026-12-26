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

/** Renders a duration as `M:SS.mmm`, or `S.mmm` under a minute. */
const formatTime = (ms: number): string => {
  const minutes = Math.floor(ms / 60_000);
  const seconds = ((ms % 60_000) / 1000).toFixed(3);

  return minutes > 0 ? `${minutes}:${seconds.padStart(6, "0")}` : seconds;
};

const formatGap = (entry: SessionEntry, leader: SessionEntry): string => {
  if (entry === leader) return "-";

  const lapsDown = leader.lapsCompleted - entry.lapsCompleted;
  if (lapsDown > 0) return `+${lapsDown} ${lapsDown === 1 ? "lap" : "laps"}`;

  if (entry.totalTimeMs === undefined || leader.totalTimeMs === undefined) return "";

  return `+${formatTime(entry.totalTimeMs - leader.totalTimeMs)}`;
};

interface Row {
  position: string;
  car: string;
  driver: string;
  class: string;
  laps: string;
  gap: string;
  best: string;
  /** Trails the row's best lap; set only on the session's best. */
  marker: string;
}

const header: Row = {
  position: "Pos",
  car: "Car",
  driver: "Driver",
  class: "Class",
  laps: "Laps",
  gap: "Gap",
  best: "Best",
  marker: "",
};

const FASTEST_LAP = "★";

/** Width of a column: its widest cell, header included. */
const widthOf = (rows: Row[], column: keyof Row): number =>
  Math.max(...rows.map((row) => row[column].length));

/**
 * Lays rows out as a two-line-per-entry table. Line one names the entry, line
 * two carries the numbers. Two narrow lines rather than one wide one, so the
 * columns survive a phone screen without wrapping.
 */
const renderTable = (rows: Row[]): string[] => {
  const all = [header, ...rows];
  const width = {
    position: widthOf(all, "position"),
    car: widthOf(all, "car"),
    class: widthOf(all, "class"),
    laps: widthOf(all, "laps"),
    gap: widthOf(all, "gap"),
    best: widthOf(all, "best"),
  };
  const indent = " ".repeat(width.position + 2);

  return all.flatMap((row) => [
    [row.position.padStart(width.position), row.car.padEnd(width.car), row.driver].join("  "),
    indent +
      [
        row.class.padEnd(width.class),
        row.laps.padStart(width.laps),
        row.gap.padStart(width.gap),
        row.best.padStart(width.best),
      ]
        .join("  ")
        .concat(row.marker === "" ? "" : ` ${row.marker}`)
        .trimEnd(),
  ]);
};

/**
 * Makes supplied text safe to place inside the monospace block. Markdown does
 * not render there, so only two things can break it: a backtick, which could
 * close the block, and a line break, which would split a row. Backticks become
 * a look-alike (U+02CB), and any run of whitespace becomes one space.
 */
const blockSafe = (text: string): string => text.replaceAll("`", "\u02CB").replace(/\s+/g, " ");

const codeBlock = (lines: string[]): string => ["```", ...lines, "```"].join("\n");

export const formatSessionPost = (results: SessionResults): DiscordMessage => {
  const { event, session, entries } = results;

  // toSorted, not sort: the caller's entries are not ours to reorder.
  const byPosition = entries.toSorted((a, b) => a.position - b.position);
  const classified = byPosition.filter((entry) => entry.status === "classified");
  // Non-finishers follow the classified entries, never dropped.
  const finishingOrder = [
    ...classified,
    ...byPosition.filter((entry) => entry.status !== "classified"),
  ];
  const leader = classified[0];

  const bestLaps = entries.flatMap((entry) => entry.bestLapMs ?? []);
  const sessionBestLap = bestLaps.length > 0 ? Math.min(...bestLaps) : undefined;

  const rows = finishingOrder.map(
    (entry): Row => ({
      position: entry.status === "classified" ? String(entry.position) : entry.status,
      car: `#${blockSafe(entry.driver.carNumber)}`,
      driver: blockSafe(entry.driver.name),
      class: blockSafe(entry.class),
      laps: String(entry.lapsCompleted),
      gap: leader && entry.status === "classified" ? formatGap(entry, leader) : "",
      best: entry.bestLapMs === undefined ? "" : formatTime(entry.bestLapMs),
      marker:
        entry.bestLapMs !== undefined && entry.bestLapMs === sessionBestLap ? FASTEST_LAP : "",
    }),
  );

  return {
    embeds: [
      {
        title: `${event.name} — ${session.name}`,
        description:
          rows.length === 0
            ? "No results were recorded for this session."
            : [
                codeBlock(renderTable(rows)),
                ...(sessionBestLap === undefined ? [] : [`${FASTEST_LAP} Fastest lap`]),
              ].join("\n"),
        footer: { text: event.track },
      },
    ],
  };
};
