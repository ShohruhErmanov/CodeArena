import { buildTrack } from "../backend/build.js";
import type { BackendChallengeSource, BackendLessonSource } from "../backend/types.js";
import { EXPRESS_CHALLENGES_1 } from "./challenges-1.js";
import { EXPRESS_CHALLENGES_2 } from "./challenges-2.js";
import { EXPRESS_CHALLENGES_3 } from "./challenges-3.js";
import { EXPRESS_LESSONS_1 } from "./lessons-1.js";
import { EXPRESS_LESSONS_2 } from "./lessons-2.js";
import { EXPRESS_LESSONS_3 } from "./lessons-3.js";

export { EXPRESS_MATERIALS } from "./materials.js";

/** Express.js practice (lessons 74–85), written and stored like the Node.js track. */
export const EXPRESS_LESSON_SOURCES: BackendLessonSource[] = [...EXPRESS_LESSONS_1, ...EXPRESS_LESSONS_2, ...EXPRESS_LESSONS_3];
export const EXPRESS_CHALLENGE_SOURCES: BackendChallengeSource[] = [...EXPRESS_CHALLENGES_1, ...EXPRESS_CHALLENGES_2, ...EXPRESS_CHALLENGES_3];

const TRACK = buildTrack("EXPRESS", EXPRESS_LESSON_SOURCES, EXPRESS_CHALLENGE_SOURCES);

export const EXPRESS_LESSONS = TRACK.lessons;
export const EXPRESS_CHALLENGES = TRACK.challenges;
export const PRACTICE_EXPRESS_UZ = TRACK.uz;
export const PRACTICE_EXPRESS_RU = TRACK.ru;
