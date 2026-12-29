import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { useAct } from "@/features/work/useAct";
import { Alert } from "@/features/work/parts";
import { growthApi, useRetro, type Retro as Talk } from "./growthApi";
import { Lines } from "./parts";

function Choices({ name, legend, options, chosen, onChoose }: { name: string; legend: string; options: readonly { code: string; text: string }[]; chosen: string | null; onChoose: (code: string) => void }) {
  return (
    <fieldset className="grid gap-1.5">
      <legend className="mb-1.5 font-semibold">{legend}</legend>
      {options.map(({ code, text }) => (
        <label key={code} className={cn("flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm hover:border-line-strong", chosen === code ? "border-primary/70 bg-primary/10" : "border-line")}>
          <input type="radio" name={name} value={code} checked={chosen === code} onChange={() => onChoose(code)} className="size-4 accent-primary" />
          {text}
        </label>
      ))}
    </fieldset>
  );
}

/** The talk about the sprint that has just closed. It waits closed on the board: nobody has to have it. */
export function Retro() {
  const t = useT();
  const { data, accept, reload } = useRetro();
  const { busy, problem, act } = useAct<Talk>(accept, reload);
  const [well, setWell] = useState<string | null>(null);
  const [change, setChange] = useState<string | null>(null);
  const talk = data?.talk;
  if (!talk) return null;
  const { sprint, planned, finished, lines, lastTime, given } = talk;
  const said = (options: readonly { code: string; text: string }[], code: string) => options.find((o) => o.code === code)?.text ?? "";
  return (
    <details className="rounded-xl border border-line bg-surface-solid px-4 py-3 sm:px-5">
      <summary className="cursor-pointer font-medium">{t(given ? "growth.retro.given" : "growth.retro.open", { number: sprint })}{!given && <span className="mt-0.5 block text-sm font-normal text-muted">{t("growth.retro.voluntary")}</span>}</summary>
      <div className="mt-5 grid gap-6">
        <div className="grid gap-2 text-sm">
          <p>{t("growth.retro.done", { done: finished.length, planned })}</p>
          <ul className="grid max-w-[65ch] gap-1">{finished.map(({ code, title, submissions }) => <li key={code} className="flex flex-wrap justify-between gap-x-6"><span>{title}</span><span className="text-muted">{t("growth.retro.ticket", { count: submissions })}</span></li>)}</ul>
        </div>
        <Lines talk={lines} />
        {given ? (
          <div className="grid gap-4">
            <div className="grid gap-1 text-sm"><p>{t("growth.retro.yourWell", { text: said(talk.well, given.well) })}</p><p>{t("growth.retro.yourChange", { text: said(talk.change, given.change) })}{given.seen && <span className="text-muted"> {t("growth.retro.seen")}</span>}</p></div>
            <Lines talk={[given.reply]} />
          </div>
        ) : (
          <form className="grid max-w-[65ch] gap-6" onSubmit={(e) => { e.preventDefault(); if (well && change) void act(() => growthApi.talk(well, change)); }}>
            {lastTime && <p className="text-sm">{t("growth.retro.lastTime", { text: lastTime })}</p>}
            <Choices name="well" legend={t("growth.retro.well")} options={talk.well} chosen={well} onChoose={setWell} />
            <Choices name="change" legend={t("growth.retro.change")} options={talk.change} chosen={change} onChoose={setChange} />
            <Alert>{problem}</Alert>
            <Button type="submit" className="justify-self-start" disabled={busy || !well || !change}>{t("growth.retro.send")}</Button>
          </form>
        )}
      </div>
    </details>
  );
}
