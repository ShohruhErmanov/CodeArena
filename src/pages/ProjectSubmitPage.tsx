import { Send } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { projectsApi, type Project } from "@/features/projects/api";
import { ErrorNote, Loading, ProjectBody } from "@/features/projects/components";
import { CRITERION_NAMES } from "@/features/projects/model";
import { describeApiError } from "@/lib/api/client";

/** Review what will be sent, then submit it. The mentor sees exactly this version. */
export default function ProjectSubmitPage() {
  const { id = "" } = useParams();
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
            Back to project
          </Link>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-wide">Submit for verification</h1>
          <p className="mt-1 max-w-prose text-sm text-muted">A mentor reviews this version of the project. You cannot change its content while the review is open, but you can withdraw it.</p>
        </header>
        {!project && !error && <Loading />}
        {project && (
          <>
            {!project.verification.canSubmit && (
              <p role="alert" className="rounded-lg border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
                {project.verification.submitBlockedReason ?? "This project cannot be submitted right now."}
              </p>
            )}
            <section aria-labelledby="snapshot" className="grid gap-4 rounded-xl border border-line bg-surface-solid p-5">
              <h2 id="snapshot" className="text-sm font-medium">
                What the mentor will see (version {project.revision})
              </h2>
              <div>
                <p className="font-display text-xl font-semibold">{project.title}</p>
                <p className="text-sm text-muted">{project.shortDescription}</p>
              </div>
              <ProjectBody content={project} />
            </section>
            <section aria-labelledby="criteria" className="grid gap-2">
              <h2 id="criteria" className="text-sm font-medium">
                What mentors look at
              </h2>
              <ul className="grid gap-1 text-sm text-muted sm:grid-cols-2">
                {Object.values(CRITERION_NAMES).map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
              <p className="text-xs text-muted">Mentors read your description and open your links in their own browser. CodeArena never runs or downloads your code. Verification does not award XP, REP or rank.</p>
            </section>
          </>
        )}
        <ErrorNote>{error}</ErrorNote>
        {project && (
          <div className="flex flex-wrap gap-2">
            <Button onClick={submit} disabled={sending || !project.verification.canSubmit}>
              <Send aria-hidden="true" /> {sending ? "Submitting…" : "Submit this version"}
            </Button>
            <Link to={`/projects/${id}/edit`} className={buttonVariants({ variant: "ghost" })}>
              Edit first
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
