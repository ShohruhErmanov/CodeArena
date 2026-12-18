import { formatNumber } from "@/i18n/core";
import { getLocale, translate } from "@/i18n";
import type { Difficulty } from "./api";

/** Mirrors the server's limit (PRACTICE_SOURCE_MAX) so learners see the problem before sending. */
export const SOURCE_MAX = 20_000;

export const DIFFICULTY_TONE: Record<Difficulty, "success" | "info" | "warning" | "danger"> = {
  BEGINNER: "success",
  EASY: "info",
  INTERMEDIATE: "warning",
  ADVANCED: "danger",
};

/**
 * Blocks every network load from the preview (images, fonts, links): the preview shows
 * the learner's own layout and must not become a way to call out to other sites.
 */
export const PREVIEW_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; media-src data:";

/**
 * Builds the preview document: the learner's HTML with their CSS injected as a <style>
 * at the end of <head>, so it applies like the linked style.css would. The result is
 * shown in an iframe with an empty sandbox (no scripts, forms, popups or same origin).
 */
export function buildPreviewDocument(html: string, css: string): string {
  return withHead(html, css, PREVIEW_CSP);
}

/** Puts the policy (and optional setup markup) first in <head>, and the CSS last. */
export function withHead(html: string, css: string, csp: string, setup = ""): string {
  const safeCss = css.replace(/<\/style/gi, "<\\/style");
  const head = `<meta http-equiv="Content-Security-Policy" content="${csp}">${setup}`;
  const style = `<style>${safeCss}</style>`;
  const withPolicy = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (tag) => `${tag}${head}`) : `${head}${html}`;
  return /<\/head>/i.test(withPolicy) ? withPolicy.replace(/<\/head>/i, () => `${style}</head>`) : `${withPolicy}${style}`;
}

/** Problems that would make the server reject the solution outright. */
export function sourceProblem(...sources: string[]): string | null {
  if (sources.some((source) => source.length > SOURCE_MAX)) return translate("practice.tooLong", { max: formatNumber(getLocale(), SOURCE_MAX) });
  if (sources.some((source) => source.includes("\u0000"))) return translate("practice.invalidChar");
  return null;
}

export type InstructionBlock = { kind: "text"; text: string } | { kind: "list"; items: string[] };

/** Instructions are plain text; lines starting with "- " form a bullet list. */
export function instructionBlocks(instructions: string): InstructionBlock[] {
  const blocks: InstructionBlock[] = [];
  for (const raw of instructions.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const last = blocks.at(-1);
    if (line.startsWith("- ")) {
      if (last?.kind === "list") last.items.push(line.slice(2));
      else blocks.push({ kind: "list", items: [line.slice(2)] });
    } else {
      blocks.push({ kind: "text", text: line });
    }
  }
  return blocks;
}

