import { randomInt } from "node:crypto";

/** No letters that look like digits. */
const LETTERS = "ABCDEFGHJKLMNPRSTUVWXYZ";
const letters = (count: number) => Array.from({ length: count }, () => LETTERS[randomInt(LETTERS.length)]).join("");

/** A number plate such as "CA 482 KRT": the identifier an owner sees. 11 million of them; the database keeps them unique. */
export const createPlate = (): string => `CA ${randomInt(100, 1000)} ${letters(3)}`;
