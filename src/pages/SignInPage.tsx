import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/layout/BrandMark";
import { describeApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { useSessionStore } from "@/features/session/sessionStore";
import { useT } from "@/i18n";

type Mode = "signin" | "register";

/** Only same-site paths are accepted as a return target (no open redirect). */
function safeNext(value: string | null): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/developer";
}

function Field({
  id,
  label,
  hint,
  ...input
}: { id: string; label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        name={id}
        className="h-10 rounded-md border border-line bg-surface-raised px-3 text-sm text-foreground placeholder:text-muted/70 hover:border-line-strong focus-visible:border-primary"
        aria-describedby={hint ? `${id}-hint` : undefined}
        {...input}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

/** The sign-in form. `admin` is the /admin/login view of the same form: no registration, then the dashboard. */
export default function SignInPage({ admin = false }: { admin?: boolean }) {
  const t = useT();
  const [params] = useSearchParams();
  const [mode, setMode] = useState<Mode>(!admin && params.get("mode") === "register" ? "register" : "signin");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const signIn = useSessionStore((s) => s.signIn);
  const register = useSessionStore((s) => s.register);
  const navigate = useNavigate();
  const next = admin ? "/admin" : safeNext(params.get("next"));
  const heading = admin ? t("admin.signInTitle") : mode === "signin" ? t("auth.welcomeBack") : t("auth.join");
  const lead = admin ? t("admin.signInLead") : mode === "signin" ? t("auth.signInLead") : t("auth.registerLead");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    setBusy(true);
    setError(null);
    try {
      if (mode === "signin") await signIn(email, password);
      else await register({ email, password, displayName: String(form.get("displayName") ?? "") });
      // A new player begins in the city, at home, unless a page has sent them here.
      navigate(mode === "register" && !params.get("next") ? "/" : next, { replace: true });
    } catch (caught) {
      setError(describeApiError(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex flex-1 items-start justify-center overflow-y-auto px-4 py-10 sm:items-center">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-3">
          <BrandMark className="size-10" />
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-wide">{heading}</h1>
            <p className="text-sm text-muted">{lead}</p>
          </div>
        </div>

        {!admin && <div role="tablist" aria-label={t("auth.account")} className="mb-5 grid grid-cols-2 gap-1 rounded-lg border border-line bg-surface p-1">
          {(["signin", "register"] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={mode === value}
              onClick={() => {
                setMode(value);
                setError(null);
              }}
              className={cn("h-9 rounded-md text-sm", mode === value ? "bg-primary/15 text-foreground" : "text-muted hover:text-foreground")}
            >
              {value === "signin" ? t("auth.signIn") : t("auth.createAccount")}
            </button>
          ))}
        </div>}

        <form onSubmit={onSubmit} className="grid gap-4" noValidate>
          {mode === "register" && (
            <Field id="displayName" label={t("auth.displayName")} autoComplete="nickname" required minLength={3} maxLength={32} hint={t("auth.displayNameHint")} />
          )}
          <Field id="email" label={t("auth.email")} type="email" autoComplete="email" required maxLength={254} />
          <Field
            id="password"
            label={t("auth.password")}
            type="password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            required
            minLength={mode === "register" ? 10 : 1}
            maxLength={128}
            hint={mode === "register" ? t("auth.passwordHint") : undefined}
          />
          {error && (
            <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-sm">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy} className="h-10">
            {busy ? t("auth.pleaseWait") : mode === "signin" ? t("auth.signIn") : t("auth.createAccount")}
          </Button>
        </form>
      </div>
    </main>
  );
}
