import { useCallback, useEffect, useState } from "react";
import { useCareerStore } from "@/features/career/store";
import { describeApiError } from "@/lib/api/client";
import { employmentApi, useEmployment, type DayStep, type DayStepCode, type Job } from "./api";

export interface Workplace {
  job: Job;
  /** The step of the first day whose turn it is. */
  now: DayStep | null;
  busy: boolean;
  problem: string | null;
  done: (step: DayStepCode) => Promise<boolean>;
}

/** The player's job, while they are inside the building of their own company. Coming in is the first step of the first day. */
export function useWorkplace(buildingId: string | null, inside: boolean): Workplace | null {
  const employed = useCareerStore((s) => s.identity?.status === "EMPLOYED");
  const { data, accept } = useEmployment(inside && employed);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const job = data?.job && data.job.company.buildingId === buildingId ? data.job : null;
  const done = useCallback(async (step: DayStepCode) => {
    setBusy(true);
    setProblem(null);
    try {
      accept(await employmentApi.step(step));
      return true;
    } catch (e) {
      setProblem(describeApiError(e));
      return false;
    } finally {
      setBusy(false);
    }
  }, [accept]);
  const arriving = job?.firstDay.now === "enter-building";
  useEffect(() => {
    if (!arriving) return;
    let current = true;
    employmentApi.step("enter-building").then((next) => current && accept(next), () => undefined);
    return () => {
      current = false;
    };
  }, [arriving, accept]);
  return job && { job, now: job.firstDay.steps.find((s) => s.state === "NOW") ?? null, busy, problem, done };
}

/** Whether somebody of the staff is a person the present step waits for. */
export const isAwaited = ({ now }: Workplace, staffId: string | undefined): boolean => staffId !== undefined && now !== null && now.code.startsWith("meet-") && now.talk.some((l) => l.person.staffId === staffId);
