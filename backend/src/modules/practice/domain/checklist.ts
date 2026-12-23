const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * The codes of the items a student can tick in a stored study material
 * (practice_materials.content, sections[].checks[].code). The codes are the same in every
 * language, so the English version is read. Materials without tickable items give none.
 */
export function checklistItems(content: unknown): string[] {
  const english = isRecord(content) ? content.en : null;
  if (!isRecord(english) || !Array.isArray(english.sections)) return [];
  return english.sections.flatMap((section: unknown) =>
    isRecord(section) && Array.isArray(section.checks) ? section.checks.flatMap((check: unknown) => (isRecord(check) && typeof check.code === "string" ? [check.code] : [])) : [],
  );
}
