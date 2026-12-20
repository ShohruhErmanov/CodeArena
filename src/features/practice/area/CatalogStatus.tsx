import { useT } from "@/i18n";

/** Shown while the catalogue loads, or with the reason it could not. */
export function CatalogStatus({ error }: { error: string | null }) {
  const t = useT();
  if (error === null) {
    return (
      <main role="status" className="flex flex-1 items-center justify-center text-sm text-muted">
        {t("practice.loading")}
      </main>
    );
  }
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <p role="alert" className="max-w-md rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
        {error}
      </p>
    </main>
  );
}
