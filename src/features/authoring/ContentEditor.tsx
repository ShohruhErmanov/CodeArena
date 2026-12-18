import { Button } from "@/components/ui/button";
import { LEVEL_NAMES, type SkillLevel } from "@/features/skills/api";
import { useT } from "@/i18n";
import { levelName } from "@/i18n/content";
import { newQuestion, type Draft, type Question, type TestCase } from "./model";

export const panel = "grid min-w-0 gap-4 rounded-xl border border-line bg-surface-solid p-4 sm:p-6";
export const field = "block w-full min-w-0 rounded-md border border-line bg-surface-raised px-3 py-2 text-sm focus:border-primary";
export function LevelOptions() {
  const t = useT();
  return Object.entries(LEVEL_NAMES).map(([level, name]) => <option value={level} key={level}>{levelName(t, level, name)}</option>);
}

function replace<T>(list: T[], at: number, value: T) {
  return list.map((item, index) => index === at ? value : item);
}

export function QuestionEditor({ questions, onChange }: { questions: Question[]; onChange: (next: Question[]) => void }) {
  const t = useT();
  function move(index: number, delta: number) {
    const next = questions.slice();
    next.splice(index + delta, 0, next.splice(index, 1)[0]!);
    onChange(next);
  }

  return <>
    {questions.map((q, index) => {
      const update = (patch: Partial<Question>) => onChange(replace(questions, index, { ...q, ...patch }));
      return <section key={index} className={panel} aria-label={t("authoring.question", { n: index + 1 })}>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="mr-auto font-medium">{t("authoring.question", { n: index + 1 })}</h3>
          <Button size="sm" variant="outline" disabled={!index} onClick={() => move(index, -1)}>{t("authoring.moveUp")}</Button>
          <Button size="sm" variant="outline" disabled={index === questions.length - 1} onClick={() => move(index, 1)}>{t("authoring.moveDown")}</Button>
          <Button size="sm" variant="ghost" onClick={() => onChange(questions.filter((_, i) => i !== index))}>{t("authoring.removeQuestion")}</Button>
        </div>
        <label>{t("authoring.prompt")}<textarea className={field} maxLength={1000} value={q.prompt} onChange={(e) => update({ prompt: e.target.value })} /></label>
        <div className="grid items-end gap-3 sm:grid-cols-3">
          <label>{t("authoring.pointsLabel")}<input className={field} type="number" min={1} max={1000} value={q.points} onChange={(e) => update({ points: +e.target.value })} /></label>
          <label>{t("authoring.difficulty")}<select className={field} value={q.difficulty ?? ""} onChange={(e) => update({ difficulty: (e.target.value || undefined) as SkillLevel | undefined })}>
            <option value="">{t("authoring.unspecified")}</option><LevelOptions />
          </select></label>
          <label className="py-2"><input type="checkbox" checked={q.multiple} onChange={(e) => update({ multiple: e.target.checked, correctOptionIds: [] })} /> {t("authoring.multiple")}</label>
        </div>
        <p className="text-muted">{q.multiple ? t("authoring.markAnswers") : t("authoring.markAnswer")}</p>
        {q.options.map(({ id, text }, i) => <div key={id} className="flex items-center gap-3">
          <input type={q.multiple ? "checkbox" : "radio"} name={"key-" + index} aria-label={t("authoring.correctOption", { id })}
            checked={q.correctOptionIds.includes(id)} onChange={(e) => update({
              correctOptionIds: !q.multiple ? [id] : e.target.checked ? [...q.correctOptionIds, id] : q.correctOptionIds.filter((key) => key !== id),
            })} />
          <input className={field} aria-label={t("authoring.option", { id })} maxLength={1000} placeholder={t("authoring.option", { id })}
            value={text} onChange={(e) => update({ options: replace(q.options, i, { id, text: e.target.value }) })} />
          <Button size="sm" variant="ghost" aria-label={t("authoring.removeOption", { id })} onClick={() => update({
            options: q.options.filter((o) => o.id !== id), correctOptionIds: q.correctOptionIds.filter((key) => key !== id),
          })}>{t("authoring.remove")}</Button>
        </div>)}
        <Button className="justify-self-start" variant="secondary" size="sm" disabled={q.options.length >= 6} onClick={() => {
          const id = [..."abcdefghijklmnopqrstuvwxyz"].find((key) => !q.options.some((o) => o.id === key))!;
          update({ options: [...q.options, { id, text: "" }] });
        }}>{t("authoring.addOption")}</Button>
        <label>{t("authoring.explanation")}<textarea maxLength={2000} className={field} value={q.explanation ?? ""} onChange={(e) => update({ explanation: e.target.value })} /></label>
      </section>;
    })}
    <Button className="justify-self-start" variant="secondary" disabled={questions.length >= 50}
      onClick={() => onChange([...questions, newQuestion()])}>{t("authoring.addQuestion")}</Button>
  </>;
}

type Practical = NonNullable<Draft["practical"]>;
export function PracticalEditor({ value, onChange }: { value: Practical; onChange: (next: Practical) => void }) {
  const t = useT();
  const update = (patch: Partial<Practical>) => onChange({ ...value, ...patch });
  return <section className={panel}>
    <h2 className="text-lg font-medium">{t("authoring.challenge")}</h2>
    <label>{t("authoring.problem")}<textarea className={field} maxLength={2000} value={value.description} onChange={(e) => update({ description: e.target.value })} /></label>
    <div className="grid gap-3 sm:grid-cols-3">
      <label>{t("authoring.functionName")}<input className={field} maxLength={80} value={value.functionName} onChange={(e) => update({ functionName: e.target.value })} /></label>
      <label>{t("authoring.signature")}<input className={field} maxLength={250} value={value.signature} onChange={(e) => update({ signature: e.target.value })} /></label>
      <label>{t("authoring.sourceLimit")}<input type="number" className={field} min={1} max={20000} value={value.maxSourceLength} onChange={(e) => update({ maxSourceLength: +e.target.value })} /></label>
    </div>
    <label>{t("authoring.starterCode")}<textarea rows={6} spellCheck={false} className={field + " font-mono"} maxLength={20000}
      value={value.starterCode} onChange={(e) => update({ starterCode: e.target.value })} /></label>
    <p className="text-muted">{t("authoring.argumentsHint")}</p>
    {value.tests.map((test, index) => {
      const change = (patch: Partial<TestCase>) => update({ tests: replace(value.tests, index, { ...test, ...patch }) });
      return <fieldset className="grid min-w-0 gap-3 border-t border-line pt-3 sm:grid-cols-2" key={index}>
        <legend>{t("authoring.caseLabel", { n: index + 1, kind: test.hidden ? t("authoring.hiddenTest") : t("authoring.publicExample") })}</legend>
        <label>{t("authoring.arguments")}<textarea className={field + " font-mono"} value={test.input} onChange={(e) => change({ input: e.target.value })} /></label>
        <label>{t("authoring.expected")}<textarea className={field + " font-mono"} value={test.expected} onChange={(e) => change({ expected: e.target.value })} /></label>
        <label>{t("authoring.pointsLabel")}<input type="number" min={1} max={1000} className={field} value={test.points} onChange={(e) => change({ points: +e.target.value })} /></label>
        <div className="flex items-center justify-between">
          <label><input type="checkbox" checked={test.hidden} onChange={(e) => change({ hidden: e.target.checked })} /> {t("authoring.hidden")}</label>
          <Button variant="ghost" size="sm" onClick={() => update({ tests: value.tests.filter((_, i) => i !== index) })}>{t("authoring.removeCase")}</Button>
        </div>
      </fieldset>;
    })}
    <Button className="justify-self-start" variant="secondary" disabled={value.tests.length >= 30}
      onClick={() => update({ tests: [...value.tests, { input: "[]", expected: "null", hidden: true, points: 1 }] })}>{t("authoring.addCase")}</Button>
  </section>;
}
