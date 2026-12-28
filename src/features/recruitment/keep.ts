/** What is not handed in yet, kept in this browser so that a reload or a closed tab loses no work. Never needed to go on. */
const KEY = "codearena.application.";

export function kept<T>(name: string): T | undefined {
  try {
    return JSON.parse(localStorage.getItem(KEY + name) ?? "null") ?? undefined;
  } catch {
    return undefined;
  }
}

export function keep(name: string, value: unknown): void {
  try {
    if (value === undefined) localStorage.removeItem(KEY + name);
    else localStorage.setItem(KEY + name, JSON.stringify(value));
  } catch {
    // Private windows and full storage: the page works without it.
  }
}
