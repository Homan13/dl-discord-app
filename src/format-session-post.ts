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

const formatRaceGap = (entry: SessionEntry, leader: SessionEntry): string => {
  if (entry === leader) return "-";

  const lapsDown = leader.lapsCompleted - entry.lapsCompleted;
  if (lapsDown > 0) return `+${lapsDown} ${lapsDown === 1 ? "lap" : "laps"}`;

  if (entry.totalTimeMs === undefined || leader.totalTimeMs === undefined) return "";

  return `+${formatTime(entry.totalTimeMs - leader.totalTimeMs)}`;
};

/**
 * Makes supplied text safe to place inside the monospace block. Markdown does
 * not render there, so only two things can break it: a backtick, which could
 * close the block, and a line break, which would split a row. Backticks become
 * a look-alike (U+02CB), and any run of whitespace becomes one space.
 */
const blockSafe = (text: string): string => text.replaceAll("`", "\u02CB").replace(/\s+/g, " ");

const FASTEST_LAP = "★";

/** A column on a row's second line, which carries the numbers. */
interface StatColumn {
  header: string;
  align: "left" | "right";
}

const classColumn: StatColumn = { header: "Class", align: "left" };
const lapsColumn: StatColumn = { header: "Laps", align: "right" };
const gapColumn: StatColumn = { header: "Gap", align: "right" };
const bestColumn: StatColumn = { header: "Best", align: "right" };

interface Row {
  position: string;
  car: string;
  driver: string;
  /** One cell per stat column, in the layout's column order. */
  stats: string[];
  /** Trails the row; set only on the session's best lap. */
  marker: string;
}

/** What a session type shows: the columns, and the rows in display order. */
interface Layout {
  columns: StatColumn[];
  rows: Row[];
  /** Whether the post marks the session's best lap. */
  marksFastestLap: boolean;
}

const identity = (entry: SessionEntry) => ({
  car: `#${blockSafe(entry.driver.carNumber)}`,
  driver: blockSafe(entry.driver.name),
});

const bestLapOf = (entry: SessionEntry): string =>
  entry.bestLapMs === undefined ? "" : formatTime(entry.bestLapMs);

/** A race leads with finishing position, laps completed and gap. */
const raceLayout = (entries: SessionEntry[]): Layout => {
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

  return {
    columns: [classColumn, lapsColumn, gapColumn, bestColumn],
    marksFastestLap: sessionBestLap !== undefined,
    rows: finishingOrder.map((entry) => ({
      position: entry.status === "classified" ? String(entry.position) : entry.status,
      ...identity(entry),
      stats: [
        blockSafe(entry.class),
        String(entry.lapsCompleted),
        leader && entry.status === "classified" ? formatRaceGap(entry, leader) : "",
        bestLapOf(entry),
      ],
      marker:
        entry.bestLapMs !== undefined && entry.bestLapMs === sessionBestLap ? FASTEST_LAP : "",
    })),
  };
};

/**
 * Qualifying and practice lead with best lap, ranked fastest first. A
 * finishing order means nothing outside a race. Qualifying adds the gap to
 * pole; practice adds how many laps each driver ran.
 */
const bestLapLayout = (entries: SessionEntry[], extra: "gapToPole" | "laps"): Layout => {
  // Only an eligible entry with a timed lap is ranked. A DQ or DNS is not,
  // however fast its lap: a disqualified car must never be shown on pole.
  const isRanked = (entry: SessionEntry): entry is SessionEntry & { bestLapMs: number } =>
    entry.bestLapMs !== undefined && entry.status !== "DQ" && entry.status !== "DNS";

  const ranked = entries.filter(isRanked).toSorted((a, b) => a.bestLapMs - b.bestLapMs);
  const unranked = entries
    .filter((entry) => !isRanked(entry))
    .toSorted((a, b) => a.position - b.position);
  const byBestLap = [...ranked, ...unranked];
  const pole = ranked[0];

  const positionOf = (entry: SessionEntry, index: number): string => {
    if (isRanked(entry)) return String(index + 1);
    return entry.status === "classified" ? "" : entry.status;
  };

  const gapToPole = (entry: SessionEntry): string => {
    if (!isRanked(entry) || pole === undefined) return "";
    if (entry === pole) return "-";
    return `+${formatTime(entry.bestLapMs - pole.bestLapMs)}`;
  };

  return {
    columns:
      extra === "gapToPole"
        ? [classColumn, bestColumn, gapColumn]
        : [classColumn, lapsColumn, bestColumn],
    marksFastestLap: false,
    rows: byBestLap.map((entry, index) => ({
      position: positionOf(entry, index),
      ...identity(entry),
      stats:
        extra === "gapToPole"
          ? [blockSafe(entry.class), bestLapOf(entry), gapToPole(entry)]
          : [blockSafe(entry.class), String(entry.lapsCompleted), bestLapOf(entry)],
      marker: "",
    })),
  };
};

/** Width of a column: its widest cell, header included. */
const widthOf = (cells: string[]): number => Math.max(...cells.map((cell) => cell.length));

/**
 * Lays rows out as a two-line-per-entry table. Line one names the entry, line
 * two carries the numbers. Two narrow lines rather than one wide one, so the
 * columns survive a phone screen without wrapping.
 */
const renderTable = ({ columns, rows }: Layout): string[] => {
  const header: Row = {
    position: "Pos",
    car: "Car",
    driver: "Driver",
    stats: columns.map((column) => column.header),
    marker: "",
  };
  const all = [header, ...rows];
  const positionWidth = widthOf(all.map((row) => row.position));
  const carWidth = widthOf(all.map((row) => row.car));
  const statWidths = columns.map((_, i) => widthOf(all.map((row) => row.stats[i] ?? "")));
  const indent = " ".repeat(positionWidth + 2);

  return all.flatMap((row) => [
    [row.position.padStart(positionWidth), row.car.padEnd(carWidth), row.driver].join("  "),
    indent +
      columns
        .map((column, i) => {
          const cell = row.stats[i] ?? "";
          const width = statWidths[i] ?? 0;
          return column.align === "left" ? cell.padEnd(width) : cell.padStart(width);
        })
        .join("  ")
        .concat(row.marker === "" ? "" : ` ${row.marker}`)
        .trimEnd(),
  ]);
};

const codeBlock = (lines: string[]): string => ["```", ...lines, "```"].join("\n");

const layoutFor = ({ session, entries }: SessionResults): Layout => {
  switch (session.type) {
    case "race":
      return raceLayout(entries);
    case "qualifying":
      return bestLapLayout(entries, "gapToPole");
    default:
      // Practice, and any type DriverLink sends that this code does not know.
      // Best laps mean something in any timed session; a finishing order
      // only means something in a race.
      return bestLapLayout(entries, "laps");
  }
};

export const formatSessionPost = (results: SessionResults): DiscordMessage => {
  const { event, session, entries } = results;
  const layout = layoutFor(results);

  return {
    embeds: [
      {
        title: `${event.name} — ${session.name}`,
        description:
          entries.length === 0
            ? "No results were recorded for this session."
            : [
                codeBlock(renderTable(layout)),
                ...(layout.marksFastestLap ? [`${FASTEST_LAP} Fastest lap`] : []),
              ].join("\n"),
        footer: { text: event.track },
      },
    ],
  };
};
