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

/**
 * Makes supplied text safe as ordinary markdown, outside the monospace block:
 * characters that would start formatting are escaped, and line breaks are
 * collapsed so a heading stays on one line.
 */
const markdownSafe = (text: string): string =>
  text.replace(/[\\*_~`|>#]/g, (char) => `\\${char}`).replace(/\s+/g, " ");

/**
 * Shortens text longer than `max` characters, ending it with a visible "…".
 * Counts code points, so a cut never splits an emoji or accented letter.
 */
const clip = (text: string, max: number): string => {
  const chars = [...text];
  return chars.length <= max ? text : `${chars.slice(0, max - 1).join("")}…`;
};

/**
 * Caps on supplied text, far above anything a real Session carries. They
 * exist so that no single entry can outgrow a message, which would make it
 * impossible to post at all.
 */
const MAX_DRIVER_NAME = 48;
const MAX_CLASS_NAME = 32;
const MAX_CAR_NUMBER = 6;
/** Discord allows 256 for a title and 2048 for a footer; both stay short. */
const MAX_TITLE = 256;
const MAX_FOOTER = 256;

const FASTEST_LAP = "★";

/** A column on a row's second line, which carries the numbers. */
interface StatColumn {
  header: string;
  align: "left" | "right";
}

const classColumn: StatColumn = { header: "Class", align: "left" };
const overallColumn: StatColumn = { header: "Ovr", align: "right" };
const lapsColumn: StatColumn = { header: "Laps", align: "right" };
const gapColumn: StatColumn = { header: "Gap", align: "right" };
const bestColumn: StatColumn = { header: "Best", align: "right" };

interface Row {
  position: string;
  car: string;
  driver: string;
  /** One cell per stat column, in the table's column order. */
  stats: string[];
  /** Trails the row; set only on the session's best lap. */
  marker: string;
}

interface Table {
  columns: StatColumn[];
  rows: Row[];
}

const bestLapOf = (entry: SessionEntry): string =>
  entry.bestLapMs === undefined ? "" : formatTime(entry.bestLapMs);

/**
 * How a session type ranks and measures entries. The same rules apply to the
 * whole field and to a single Class within it, which is what lets a Class
 * section rank and gap against its own leader.
 */
interface SessionRules {
  /**
   * Entries in display order. `ranked` entries are placed; `unranked` ones
   * (non-finishers, or entries without a lap time) follow, never dropped.
   */
  order(entries: SessionEntry[]): { ranked: SessionEntry[]; unranked: SessionEntry[] };
  /** The official position of a ranked entry in the whole field. */
  overallPosition(entry: SessionEntry, rank: number): string;
  /** The columns that follow the leading Class or overall-position column. */
  columns: StatColumn[];
  /** An entry's cells, measured against the leader of the group it is listed in. */
  stats(entry: SessionEntry, leader: SessionEntry | undefined, ranked: boolean): string[];
  marker(entry: SessionEntry): string;
}

const byPosition = (a: SessionEntry, b: SessionEntry) => a.position - b.position;

/** A race leads with finishing position, laps completed and gap. */
const raceRules = (entries: SessionEntry[]): SessionRules => {
  const bestLaps = entries.flatMap((entry) => entry.bestLapMs ?? []);
  const sessionBestLap = bestLaps.length > 0 ? Math.min(...bestLaps) : undefined;

  return {
    // toSorted, not sort: the caller's entries are not ours to reorder.
    order: (group) => ({
      ranked: group.filter((entry) => entry.status === "classified").toSorted(byPosition),
      unranked: group.filter((entry) => entry.status !== "classified").toSorted(byPosition),
    }),
    // The timing system's finishing position is the official one.
    overallPosition: (entry) => String(entry.position),
    columns: [lapsColumn, gapColumn, bestColumn],
    stats: (entry, leader, ranked) => [
      String(entry.lapsCompleted),
      ranked && leader ? formatRaceGap(entry, leader) : "",
      bestLapOf(entry),
    ],
    marker: (entry) =>
      entry.bestLapMs !== undefined && entry.bestLapMs === sessionBestLap ? FASTEST_LAP : "",
  };
};

// Only an eligible entry with a timed lap is ranked by best lap. A DQ or DNS
// is not, however fast its lap: a disqualified car must never be shown on pole.
const hasRankedLap = (entry: SessionEntry): entry is SessionEntry & { bestLapMs: number } =>
  entry.bestLapMs !== undefined && entry.status !== "DQ" && entry.status !== "DNS";

/**
 * Qualifying and practice lead with best lap, ranked fastest first. A
 * finishing order means nothing outside a race. Qualifying adds the gap to
 * pole; practice adds how many laps each driver ran.
 */
const bestLapRules = (extra: "gapToPole" | "laps"): SessionRules => ({
  order: (group) => ({
    // Equal laps fall back to the timing system's order, never arrival order,
    // so the same Session always ranks (and orders its Classes) the same way.
    ranked: group
      .filter(hasRankedLap)
      .toSorted((a, b) => a.bestLapMs - b.bestLapMs || byPosition(a, b)),
    unranked: group.filter((entry) => !hasRankedLap(entry)).toSorted(byPosition),
  }),
  overallPosition: (_, rank) => String(rank),
  columns: extra === "gapToPole" ? [bestColumn, gapColumn] : [lapsColumn, bestColumn],
  stats: (entry, pole, ranked) => {
    if (extra === "laps") return [String(entry.lapsCompleted), bestLapOf(entry)];

    let gap = "";
    if (ranked && entry === pole) gap = "-";
    else if (ranked && entry.bestLapMs !== undefined && pole?.bestLapMs !== undefined) {
      gap = `+${formatTime(entry.bestLapMs - pole.bestLapMs)}`;
    }
    return [bestLapOf(entry), gap];
  },
  marker: () => "",
});

const rulesFor = ({ session, entries }: SessionResults): SessionRules => {
  switch (session.type) {
    case "race":
      return raceRules(entries);
    case "qualifying":
      return bestLapRules("gapToPole");
    default:
      // Practice, and any type DriverLink sends that this code does not know.
      // Best laps mean something in any timed session; a finishing order
      // only means something in a race.
      return bestLapRules("laps");
  }
};

/**
 * Builds one table from a group of entries. For the whole field, the leading
 * column is each entry's Class and Pos is its overall position. For a Class
 * section, Class would repeat on every row, so the leading column becomes the
 * overall position and Pos is the position within the Class.
 */
const buildTable = (
  rules: SessionRules,
  group: SessionEntry[],
  lead: { kind: "class" } | { kind: "overall"; positions: Map<SessionEntry, string> },
): Table => {
  const { ranked, unranked } = rules.order(group);
  const leader = ranked[0];

  const row = (entry: SessionEntry, position: string, isRanked: boolean): Row => ({
    position,
    car: `#${clip(blockSafe(entry.driver.carNumber), MAX_CAR_NUMBER)}`,
    driver: clip(blockSafe(entry.driver.name), MAX_DRIVER_NAME),
    stats: [
      lead.kind === "class"
        ? clip(blockSafe(entry.class), MAX_CLASS_NAME)
        : (lead.positions.get(entry) ?? ""),
      ...rules.stats(entry, leader, isRanked),
    ],
    marker: rules.marker(entry),
  });

  return {
    columns: [lead.kind === "class" ? classColumn : overallColumn, ...rules.columns],
    rows: [
      ...ranked.map((entry, i) =>
        row(entry, lead.kind === "class" ? rules.overallPosition(entry, i + 1) : String(i + 1), true),
      ),
      ...unranked.map((entry) =>
        row(entry, entry.status === "classified" ? "" : entry.status, false),
      ),
    ],
  };
};

/** Width of a column: its widest cell, header included. */
const widthOf = (cells: string[]): number => Math.max(...cells.map((cell) => cell.length));

/**
 * Lays rows out as a two-line-per-entry table. Line one names the entry, line
 * two carries the numbers. Two narrow lines rather than one wide one, so the
 * columns survive a phone screen without wrapping.
 */
const renderTable = ({ columns, rows }: Table): string[] => {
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

/**
 * The tables a post shows. A single-Class field is one table. A multi-Class
 * field is one section per Class, ordered by each Class's best overall result,
 * so the same Session always renders its Classes in the same order.
 */
const sectionsFor = (
  rules: SessionRules,
  entries: SessionEntry[],
): { heading?: string; table: Table }[] => {
  const { ranked, unranked } = rules.order(entries);
  const overallOrder = [...ranked, ...unranked];
  const classes = [...new Set(overallOrder.map((entry) => entry.class))];

  if (classes.length <= 1) return [{ table: buildTable(rules, entries, { kind: "class" }) }];

  const positions = new Map(
    ranked.map((entry, i) => [entry, rules.overallPosition(entry, i + 1)] as const),
  );

  return classes.map((className) => ({
    heading: className,
    table: buildTable(
      rules,
      entries.filter((entry) => entry.class === className),
      { kind: "overall", positions },
    ),
  }));
};

/** Discord's documented limit on an embed's description. */
const DESCRIPTION_LIMIT = 4096;
const FASTEST_LAP_KEY = `${FASTEST_LAP} Fastest lap`;

/**
 * A unit of a post's description that is never split across messages: a
 * Class section, or one part of a Class too large for a message on its own.
 */
interface Block {
  text: string;
  /** Whether the block shows the fastest-lap marker, and so needs its key. */
  hasMarker: boolean;
}

/**
 * Turns one section into blocks. A section that fits in a message is one
 * block. One that does not is cut between entries into parts that each fit,
 * every part repeating the column headers so it reads on its own, and later
 * parts headed "(continued)". No entry is ever dropped.
 */
const blocksForSection = (heading: string | undefined, table: Table): Block[] => {
  const [headerLine1 = "", headerLine2 = "", ...rowLines] = renderTable(table);
  // Two lines per entry, kept together.
  const entries = table.rows.map((row, i) => ({
    lines: rowLines.slice(i * 2, i * 2 + 2),
    hasMarker: row.marker !== "",
  }));

  const blockOf = (part: typeof entries, partHeading: string | undefined): Block => ({
    text: [
      ...(partHeading === undefined ? [] : [`**${markdownSafe(partHeading)}**`]),
      codeBlock([headerLine1, headerLine2, ...part.flatMap((entry) => entry.lines)]),
    ].join("\n"),
    hasMarker: part.some((entry) => entry.hasMarker),
  });

  const name = heading === undefined ? undefined : clip(heading, MAX_CLASS_NAME);
  const headingFor = (partIndex: number) =>
    name === undefined || partIndex === 0 ? name : `${name} (continued)`;

  // Room is measured with the fastest-lap key included, so a part always
  // fits whether or not it ends up needing the key.
  const fits = (block: Block) => descriptionFrom([{ ...block, hasMarker: true }]).length <= DESCRIPTION_LIMIT;

  const parts: (typeof entries)[] = [];
  for (const entry of entries) {
    const current = parts.at(-1);
    if (current && fits(blockOf([...current, entry], headingFor(parts.length - 1)))) {
      current.push(entry);
    } else {
      parts.push([entry]);
    }
  }

  return parts.map((part, i) => blockOf(part, headingFor(i)));
};

const blocksFor = (rules: SessionRules, entries: SessionEntry[]): Block[] =>
  sectionsFor(rules, entries).flatMap(({ heading, table }) => blocksForSection(heading, table));

const descriptionFrom = (blocks: Block[]): string =>
  [
    ...blocks.map((block) => block.text),
    ...(blocks.some((block) => block.hasMarker) ? [FASTEST_LAP_KEY] : []),
  ].join("\n");

/**
 * Fills messages with blocks in order, starting a new message whenever the
 * next block would push a description past Discord's limit. Blocks are never
 * reordered, so the parts read in sequence.
 */
const packIntoMessages = (blocks: Block[]): Block[][] =>
  blocks.reduce<Block[][]>((messages, block) => {
    const current = messages.at(-1);
    if (current && descriptionFrom([...current, block]).length <= DESCRIPTION_LIMIT) {
      current.push(block);
    } else {
      messages.push([block]);
    }
    return messages;
  }, []);

/** Numbers each part of a split post. The part number is never what gets cut. */
const titleOfPart = (title: string, index: number, count: number): string => {
  if (count === 1) return clip(title, MAX_TITLE);
  const part = ` (${index + 1}/${count})`;
  return clip(title, MAX_TITLE - part.length) + part;
};

/**
 * Returns the messages to post, in order. Usually one; a field too large for
 * one message is split across several at Class boundaries, never truncated.
 */
export const formatSessionPost = (results: SessionResults): DiscordMessage[] => {
  const { event, session, entries } = results;
  const title = `${event.name} — ${session.name}`;
  const footer = { text: clip(event.track, MAX_FOOTER) };

  if (entries.length === 0) {
    return [
      {
        embeds: [
          {
            title: clip(title, MAX_TITLE),
            description: "No results were recorded for this session.",
            footer,
          },
        ],
      },
    ];
  }

  const messages = packIntoMessages(blocksFor(rulesFor(results), entries));

  return messages.map((blocks, i) => ({
    embeds: [
      {
        title: titleOfPart(title, i, messages.length),
        description: descriptionFrom(blocks),
        footer,
      },
    ],
  }));
};
