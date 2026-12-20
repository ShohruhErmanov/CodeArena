/**
 * Makes JSX readable for the plain JavaScript scanner behind source checks
 * (domain/js-source.ts). Without this, the slash of "</li>" or "/>" looks like the start of a
 * regular expression, and the apostrophe of "Don't" in a paragraph like the start of a string,
 * and the code after it would not be seen.
 */
export const scannableJsx = (source: string): string =>
  source
    .replace(/<\//g, "< ")
    .replace(/\/>/g, " >")
    .replace(/(\p{L})'(?=\p{L})/gu, "$1 ");
