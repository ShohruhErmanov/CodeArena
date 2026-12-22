import { createInterface } from "node:readline/promises";
import { z } from "zod";
import { SketchfabApi } from "./api.js";
import { approve } from "./approval.js";
import { loadConfig } from "./config.js";
import { checkEligibility } from "./license.js";
import { CATEGORIES } from "./registry.js";
import { exclusive, projectRoot } from "./workspace.js";

async function main() {
  if (!process.stdin.isTTY) throw new Error();
  const uid = z.string().regex(/^[a-f0-9]{32}$/).parse(process.argv[2]);
  const category = z.enum(CATEGORIES).parse(process.argv[3]);
  const config = loadConfig();
  const root = await projectRoot(process.env.CODEARENA_ROOT);
  const model = await new SketchfabApi().getModel(uid);
  const gate = checkEligibility(model, config.allowedLicenses);
  if (!gate.eligible || uid !== model.uid || !model.archives?.glb) throw new Error();
  console.error(JSON.stringify({ root, category, uid, title: model.name, creator: model.user.username,
    license: gate.licenseSlug, obligations: gate.obligations, bytes: model.archives.glb.size }));
  const answer = gate.licenseSlug === "by-sa" ? "APPROVE SHAREALIKE" : "APPROVE";
  const cli = createInterface({ input: process.stdin, output: process.stderr });
  try {
    if (await cli.question("Type " + answer + " for this single download: ") !== answer) return;
    await exclusive(root, "approve", () => approve(root, model, category));
    console.error("Approved once for 15 minutes.");
  } finally { cli.close(); }
}

main().catch(() => { console.error("No grant issued. Check the terminal, UID, category, licence, root and outstanding approvals."); process.exitCode = 1; });
