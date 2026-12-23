import { buildTrack } from "./build.js";
import { BACKEND_CHALLENGES_1 } from "./challenges-1.js";
import { BACKEND_CHALLENGES_2 } from "./challenges-2.js";
import { BACKEND_CHALLENGES_3 } from "./challenges-3.js";
import { BACKEND_LESSONS_1 } from "./lessons-1.js";
import { BACKEND_LESSONS_2 } from "./lessons-2.js";
import { BACKEND_LESSONS_3 } from "./lessons-3.js";
import type { BackendChallengeSource, BackendLessonSource } from "./types.js";

export { materialContent, type ChallengeTranslations, type LocalizedLessonContent } from "./build.js";
export { BACKEND_MATERIALS } from "./materials.js";

export const BACKEND_LESSON_SOURCES: BackendLessonSource[] = [...BACKEND_LESSONS_1, ...BACKEND_LESSONS_2, ...BACKEND_LESSONS_3];
export const BACKEND_CHALLENGE_SOURCES: BackendChallengeSource[] = [...BACKEND_CHALLENGES_1, ...BACKEND_CHALLENGES_2, ...BACKEND_CHALLENGES_3];

/** Lesson 62 opens without any frontend work. */
const TRACK = buildTrack("BACKEND", BACKEND_LESSON_SOURCES, BACKEND_CHALLENGE_SOURCES);

export const BACKEND_LESSONS = TRACK.lessons;
export const BACKEND_CHALLENGES = TRACK.challenges;
/** uz/ru texts in the shape of the other tracks' translation maps (applied by practice-i18n.ts). */
export const PRACTICE_BACKEND_UZ = TRACK.uz;
export const PRACTICE_BACKEND_RU = TRACK.ru;
