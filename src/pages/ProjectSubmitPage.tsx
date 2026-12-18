import { Send } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { projectsApi, type Project } from "@/features/projects/api";
import { ErrorNote, Loading, ProjectBody } from "@/features/projects/components";
import { blockedReasonText, CRITERION_NAMES } from "@/features/projects/model";
import { describeApiError } from "@/lib/api/client";
import { useT } from "@/i18n";

/** Review what will be sent, then submit it. The mentor sees exactly this version. */
export default function ProjectSubmitPage() {
  const { id = "" } = useParams();
  const t = useT();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    projectsApi
      .get(id)
      .then((p) => active && setProject(p))
      .catch((e: unknown) => active && setError(describeApiError(e)));
    return () => {
      active = false;
    };
  }, [id]);

  async function submit() {
    setSending(true);
    setError(null);
    try {
      await projectsApi.submit(id);
      navigate(`/projects/${id}`);
    } catch (e) {
      setError(describeApiError(e));
      setSending(false);
    }
  }

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-3xl gap-6 px-4 py-8 sm:px-6">
        <header>
          <Link to={`/projects/${id}`} className="text-sm text-muted hover:text-foreground">
            {t("projects.backToProject")}
          </Link>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-wide">{t("projects.submitTitle")}</h1>
          <p className="mt-1 max-w-prose text-sm text-muted">{t("projects.submitLead")}</p>
        </header>
        {!project && !error && <Loading />}
        {project && (
          <>
            {!project.verification.canSubmit && (
              <p role="alert" className="rounded-lg border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
                {project.verification.submitBlockedReason ? blockedReasonText(project.verification.submitBlockedReason) : t("projects.cannotSubmit")}
              </p>
            )}
            <section aria-labelledby="snapshot" className="grid gap-4 rounded-xl border border-line bg-surface-solid p-5">
              <h2 id="snapshot" className="text-sm font-medium">
                {t("projects.mentorWillSee", { revision: project.revision })}
              </h2>
              <div>
                <p className="font-display text-xl font-semibold">{project.title}</p>
                <p className="text-sm text-muted">{project.shortDescription}</p>
              </div>
              <ProjectBody content={project} />
            </section>
            <section aria-labelledby="criteria" className="grid gap-2">
              <h2 id="criteria" className="text-sm font-medium">
                {t("projects.mentorsLookAt")}
              </h2>
              <ul className="grid gap-1 text-sm text-muted sm:grid-cols-2">
                {Object.values(CRITERION_NAMES).map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
              <p className="text-xs text-muted">{t("projects.mentorsNote")}</p>
            </section>
          </>
        )}
        <ErrorNote>{error}</ErrorNote>
        {project && (
          <div className="flex flex-wrap gap-2">
            <Button onClick={submit} disabled={sending || !project.verification.canSubmit}>
              <Send aria-hidden="true" /> {sending ? t("projects.submitting") : t("projects.submitThis")}
            </Button>
            <Link to={`/projects/${id}/edit`} className={buttonVariants({ variant: "ghost" })}>
              {t("projects.editFirst")}
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
