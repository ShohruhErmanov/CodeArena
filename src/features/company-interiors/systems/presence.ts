/**
 * Who draws a building with rooms, read every frame by both sides: the landmark shows its lit stand-in until the rooms
 * are there, and the rooms stay hidden while the building is only a silhouette.
 */
const detailed = new Set<string>();
const furnished = new Set<string>();

const mark = (set: Set<string>, id: string, on: boolean) => void (on ? set.add(id) : set.delete(id));
export const markDetailed = (id: string, on: boolean): void => mark(detailed, id, on);
export const markFurnished = (id: string, on: boolean): void => mark(furnished, id, on);
export const isDetailed = (id: string): boolean => detailed.has(id);
export const isFurnished = (id: string): boolean => furnished.has(id);
