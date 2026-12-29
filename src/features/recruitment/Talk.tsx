import { ArrowDown, ArrowUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/features/practice/backend/Prose";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import type { AnswerValue, Question } from "./api";
import { keep, kept } from "./keep";

const OPTION = "flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 text-left has-focus-visible:outline-2 has-focus-visible:outline-primary";
const chosen = (on: boolean) => (on ? "border-primary bg-primary/15" : "border-line hover:border-line-strong");

function Choices({ name, options, value, onChange, code = false }: { name: string; options: readonly string[]; value: AnswerValue | undefined; onChange: (value: number) => void; code?: boolean }) {
  const t = useT();
  return (
    <fieldset className={cn("grid", code ? "overflow-x-auto rounded-lg border border-line bg-[#0b1222] py-1 font-mono text-[13px]" : "gap-2")}>
      <legend className={cn("text-sm text-muted", code ? "sr-only" : "mb-2")}>{t(code ? "recruitment.talk.line" : "recruitment.talk.choose")}</legend>
      {options.map((option, i) => (
        <label key={i} className={code ? cn("flex cursor-pointer gap-4 px-3 py-0.5 whitespace-pre has-focus-visible:outline-2 has-focus-visible:outline-primary", value === i ? "bg-primary/30" : "hover:bg-white/5") : cn(OPTION, chosen(value === i))}>
          <input type="radio" name={name} checked={value === i} onChange={() => onChange(i)} className={code ? "sr-only" : "mt-1 accent-primary"} aria-label={code ? `${t("recruitment.talk.lineNumber", { number: i + 1 })}: ${option.trim()}` : undefined} />
          {code && <span aria-hidden="true" className="w-6 shrink-0 text-right text-muted">{i + 1}</span>}
          <span>{option || " "}</span>
        </label>
      ))}
    </fieldset>
  );
}

function Order({ items, value, onChange }: { items: readonly string[]; value: number[] | undefined; onChange: (value: number[]) => void }) {
  const t = useT();
  const order = value ?? items.map((_, i) => i);
  const swap = (a: number, b: number) => onChange(order.map((item, i) => (i === a ? order[b]! : i === b ? order[a]! : item)));
  return (
    <div className="grid gap-2">
      <p className="text-sm text-muted">{t("recruitment.talk.order")}</p>
      <ol className="grid gap-2">
        {order.map((item, i) => (
          <li key={item} className="flex items-center gap-3 rounded-lg border border-line px-4 py-2">
            <span aria-hidden="true" className="w-5 font-display font-semibold tabular-nums">{i + 1}</span>
            <span className="min-w-0 flex-1">{items[item]}</span>
            <Button size="icon" variant="ghost" disabled={i === 0} onClick={() => swap(i, i - 1)} aria-label={t("recruitment.talk.up", { item: items[item]! })}><ArrowUp /></Button>
            <Button size="icon" variant="ghost" disabled={i === order.length - 1} onClick={() => swap(i, i + 1)} aria-label={t("recruitment.talk.down", { item: items[item]! })}><ArrowDown /></Button>
          </li>
        ))}
      </ol>
      <Button variant="secondary" className="justify-self-start" aria-pressed={value !== undefined} onClick={() => onChange(order)}>{t(value ? "recruitment.talk.kept" : "recruitment.talk.keep")}</Button>
    </div>
  );
}

/** A talk, one question after another. Nothing is told about right or wrong: the answers count together, at the end. */
export function Talk({ keepAs, person, questions, busy, finish, onFinish }: {
  /** Name the answers are kept under until they are sent. */
  keepAs: string;
  person: string;
  questions: readonly Question[];
  busy: boolean;
  /** What the last button says, when it is no job interview. */
  finish?: string;
  onFinish: (answers: { code: string; value: AnswerValue }[]) => void;
}) {
  const t = useT();
  const [values, setValues] = useState<Record<string, AnswerValue>>(() => kept(keepAs) ?? {});
  const [at, setAt] = useState(() => Math.max(0, questions.findIndex((q) => values[q.code] === undefined)));
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [at]);
  const go = (to: number) => {
    moved.current = true;
    setAt(to);
  };
  const question = questions[at]!;
  const value = values[question.code];
  const answer = (given: AnswerValue) => {
    const next = { ...values, [question.code]: given };
    setValues(next);
    keep(keepAs, next);
  };
  const last = at === questions.length - 1;
  const complete = questions.every((q) => values[q.code] !== undefined);
  return (
    <section className="grid gap-5">
      <div className="flex items-baseline justify-between gap-4 text-sm text-muted">
        <span>{person}</span>
        <span className="tabular-nums">{t("recruitment.talk.question", { number: at + 1, of: questions.length })}</span>
      </div>
      <h2 ref={heading} tabIndex={-1} className="max-w-[60ch] text-xl leading-snug font-medium outline-none">{question.text}</h2>
      {question.type === "choose" && question.snippet !== undefined && <CodeBlock code={question.snippet} />}
      {question.type === "order" ? <Order key={question.code} items={question.options} value={value as number[] | undefined} onChange={answer} />
        : question.type === "line" ? <Choices key={question.code} code name={question.code} options={question.lines} value={value} onChange={answer} />
        : <Choices key={question.code} name={question.code} options={question.options} value={value} onChange={answer} />}
      <div className="flex flex-wrap justify-between gap-3">
        <Button variant="ghost" disabled={at === 0} onClick={() => go(at - 1)}>{t("recruitment.talk.back")}</Button>
        {last
          ? <Button disabled={!complete || busy} onClick={() => onFinish(questions.map(({ code }) => ({ code, value: values[code]! })))}>{finish ?? t("recruitment.talk.finish")}</Button>
          : <Button disabled={value === undefined} onClick={() => go(at + 1)}>{t("recruitment.talk.next")}</Button>}
      </div>
    </section>
  );
}
