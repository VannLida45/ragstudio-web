// The demo pages read a few plain text values from the address (?email=, ?next=, ...).

export type SearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

/** First value of a search param, or undefined. */
export function param(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
