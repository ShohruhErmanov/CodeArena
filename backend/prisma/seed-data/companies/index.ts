import { ISHNAVIS } from "./ishnavis.js";
import { KARVONSOY } from "./karvonsoy.js";
import { TANGACHI } from "./tangachi.js";
import type { SeedCompany } from "./types.js";

/** All companies are invented. A web search for the three names on 2026-12-27 found no company called so (no trademark check). */
export const COMPANIES: readonly SeedCompany[] = [KARVONSOY, ISHNAVIS, TANGACHI];
