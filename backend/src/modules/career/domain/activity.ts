const WEEK = 7 * 24 * 60 * 60 * 1000;
/** 5 January 1970 was a Monday. */
const FIRST_MONDAY = 4 * 24 * 60 * 60 * 1000;

/** How many calendar weeks, Monday to Sunday in UTC, the moments fall into. */
export const distinctWeeks = (moments: readonly (Date | null)[]): number =>
  new Set(moments.flatMap((m) => (m ? [Math.floor((m.getTime() - FIRST_MONDAY) / WEEK)] : []))).size;
