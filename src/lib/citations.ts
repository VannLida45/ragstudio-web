// Finding the citation markers inside an answer, so each one can be clicked.
// No value imports, so the unit tests can load this file on its own.

/** One piece of an answer: plain text, or a marker pointing at a source. */
export type AnswerPart = { text: string } | { citation: number };

/**
 * A marker the engine writes in the answer.
 *
 * Both spellings are seen: `[2]` and `(2)`, and a sentence backed by two
 * sources comes as `[1][2]`, `[1, 2]` or `(2, 4)`. Only a closed marker
 * matches, so a half written `[1` stays text while the answer streams.
 */
const MARKER = /\[\s*\d+(?:\s*,\s*\d+)*\s*\]|\(\s*\d+(?:\s*,\s*\d+)*\s*\)/g;

/**
 * A marker as written right after a sentence: `[2]` anywhere, `(2)` only
 * when it follows text and ends the sentence, line or answer. So "Option (2)
 * is cheaper" and a list line starting "(2) Bring your ID" stay as written.
 */
const TRAILING_MARKER =
  /[ \t]*\[\s*\d+(?:\s*,\s*\d+)*\s*\]|(?<=\S)[ \t]?\(\s*\d+(?:\s*,\s*\d+)*\s*\)(?=[.,;:!?。]|[ \t]*$|[ \t]*\n)/gm;

/**
 * The answer without its source numbers, for a chatbot whose sources are
 * hidden. The AI already leaves them out; this catches the ones it missed.
 */
export function stripCitations(answer: string): string {
  return answer.replace(TRAILING_MARKER, "");
}

/** The numbers inside one marker, e.g. "(2, 4)" to [2, 4]. */
function numbersIn(marker: string): number[] {
  return (
    marker
      .slice(1, -1)
      .split(",")
      .map((part) => Number(part.trim()))
      // "(0)" is not a source: markers are counted from 1.
      .filter((number) => Number.isInteger(number) && number > 0)
  );
}

/**
 * Splits an answer into text and citation markers.
 *
 * `[1, 2]` becomes two markers, one per source, so an answer backed by two
 * documents gives the reader a chip for each of them.
 *
 * Round brackets are only read as citations when every number in them is one
 * of `known`, the numbers the answer really came back with. Without that an
 * ordinary "(2)" in a sentence would turn into a chip pointing nowhere.
 * Square brackets are always citations: nothing else is written that way.
 */
export function splitCitations(
  answer: string,
  known: Iterable<number> = [],
): AnswerPart[] {
  const sources = new Set(known);
  const parts: AnswerPart[] = [];
  let read = 0;

  for (const match of answer.matchAll(MARKER)) {
    const marker = match[0];
    const numbers = numbersIn(marker);
    const isCitation =
      numbers.length > 0 &&
      (marker.startsWith("[") || numbers.every((n) => sources.has(n)));
    if (!isCitation) continue;

    const at = match.index;
    if (at > read) parts.push({ text: answer.slice(read, at) });
    for (const citation of numbers) parts.push({ citation });
    read = at + marker.length;
  }

  if (read < answer.length) parts.push({ text: answer.slice(read) });
  return parts;
}
