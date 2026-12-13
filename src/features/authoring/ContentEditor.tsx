import { Button } from "@/components/ui/button";
import { LEVEL_NAMES, type SkillLevel } from "@/features/skills/api";
import { newQuestion, type Draft, type Question, type TestCase } from "./model";

export const panel = "grid min-w-0 gap-4 rounded-xl border border-line bg-surface-solid p-4 sm:p-6";
export const field = "block w-full min-w-0 rounded-md border border-line bg-surface-raised px-3 py-2 text-sm focus:border-primary";
export function LevelOptions() {
  return Object.entries(LEVEL_NAMES).map(([level, name]) => <option value={level} key={level}>{name}</option>);
}

function replace<T>(list: T[], at: number, value: T) {
  return list.map((item, index) => index === at ? value : item);
}

export function QuestionEditor({ questions, onChange }: { questions: Question[]; onChange: (next: Question[]) => void }) {
  function move(index: number, delta: number) {
    const next = questions.slice();
    next.splice(index + delta, 0, next.splice(index, 1)[0]!);
    onChange(next);
  }

  return <>
    {questions.map((q, index) => {
      const update = (patch: Partial<Question>) => onChange(replace(questions, index, { ...q, ...patch }));
      return <section key={index} className={panel} aria-label={"Question " + (index + 1)}>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="mr-auto font-medium">Question {index + 1}</h3>
          <Button size="sm" variant="outline" disabled={!index} onClick={() => move(index, -1)}>Move up</Button>
          <Button size="sm" variant="outline" disabled={index === questions.length - 1} onClick={() => move(index, 1)}>Move down</Button>
          <Button size="sm" variant="ghost" onClick={() => onChange(questions.filter((_, i) => i !== index))}>Remove question</Button>
        </div>
        <label>Prompt<textarea className={field} maxLength={1000} value={q.prompt} onChange={(e) => update({ prompt: e.target.value })} /></label>
        <div className="grid items-end gap-3 sm:grid-cols-3">
          <label>Points<input className={field} type="number" min={1} max={1000} value={q.points} onChange={(e) => update({ points: +e.target.value })} /></label>
          <label>Difficulty<select className={field} value={q.difficulty ?? ""} onChange={(e) => update({ difficulty: (e.target.value || undefined) as SkillLevel | undefined })}>
            <option value="">Unspecified</option><LevelOptions />
          </select></label>
          <label className="py-2"><input type="checkbox" checked={q.multiple} onChange={(e) => update({ multiple: e.target.checked, correctOptionIds: [] })} /> Multiple answers</label>
        </div>
        <p className="text-muted">Mark the correct {q.multiple ? "answers" : "answer"} beside the options.</p>
        {q.options.map(({ id, text }, i) => <div key={id} className="flex items-center gap-3">
          <input type={q.multiple ? "checkbox" : "radio"} name={"key-" + index} aria-label={"Correct " + id}
            checked={q.correctOptionIds.includes(id)} onChange={(e) => update({
              correctOptionIds: !q.multiple ? [id] : e.target.checked ? [...q.correctOptionIds, id] : q.correctOptionIds.filter((key) => key !== id),
            })} />
          <input className={field} aria-label={"Option " + id} maxLength={1000} placeholder={"Option " + id}
            value={text} onChange={(e) => update({ options: replace(q.options, i, { id, text: e.target.value }) })} />
          <Button size="sm" variant="ghost" aria-label={"Remove option " + id} onClick={() => update({
            options: q.options.filter((o) => o.id !== id), correctOptionIds: q.correctOptionIds.filter((key) => key !== id),
          })}>Remove</Button>
        </div>)}
        <Button className="justify-self-start" variant="secondary" size="sm" disabled={q.options.length >= 6} onClick={() => {
          const id = [..."abcdefghijklmnopqrstuvwxyz"].find((key) => !q.options.some((o) => o.id === key))!;
          update({ options: [...q.options, { id, text: "" }] });
        }}>Add option</Button>
        <label>Explanation (admin only)<textarea maxLength={2000} className={field} value={q.explanation ?? ""} onChange={(e) => update({ explanation: e.target.value })} /></label>
      </section>;
    })}
    <Button className="justify-self-start" variant="secondary" disabled={questions.length >= 50}
      onClick={() => onChange([...questions, newQuestion()])}>Add question</Button>
  </>;
}

type Practical = NonNullable<Draft["practical"]>;
export function PracticalEditor({ value, onChange }: { value: Practical; onChange: (next: Practical) => void }) {
  const update = (patch: Partial<Practical>) => onChange({ ...value, ...patch });
  return <section className={panel}>
    <h2 className="text-lg font-medium">JavaScript challenge</h2>
    <label>Problem description<textarea className={field} maxLength={2000} value={value.description} onChange={(e) => update({ description: e.target.value })} /></label>
    <div className="grid gap-3 sm:grid-cols-3">
      <label>Function name<input className={field} maxLength={80} value={value.functionName} onChange={(e) => update({ functionName: e.target.value })} /></label>
      <label>Signature<input className={field} maxLength={250} value={value.signature} onChange={(e) => update({ signature: e.target.value })} /></label>
      <label>Source limit (characters)<input type="number" className={field} min={1} max={20000} value={value.maxSourceLength} onChange={(e) => update({ maxSourceLength: +e.target.value })} /></label>
    </div>
    <label>Starter code<textarea rows={6} spellCheck={false} className={field + " font-mono"} maxLength={20000}
      value={value.starterCode} onChange={(e) => update({ starterCode: e.target.value })} /></label>
    <p className="text-muted">Use a JSON array of arguments. For one array argument, wrap it in another array. Only examples appear in the student view.</p>
    {value.tests.map((t, index) => {
      const change = (patch: Partial<TestCase>) => update({ tests: replace(value.tests, index, { ...t, ...patch }) });
      return <fieldset className="grid min-w-0 gap-3 border-t border-line pt-3 sm:grid-cols-2" key={index}>
        <legend>Case {index + 1} · {t.hidden ? "Hidden test" : "Public example"}</legend>
        <label>Arguments<textarea className={field + " font-mono"} value={t.input} onChange={(e) => change({ input: e.target.value })} /></label>
        <label>Expected result<textarea className={field + " font-mono"} value={t.expected} onChange={(e) => change({ expected: e.target.value })} /></label>
        <label>Points<input type="number" min={1} max={1000} className={field} value={t.points} onChange={(e) => change({ points: +e.target.value })} /></label>
        <div className="flex items-center justify-between">
          <label><input type="checkbox" checked={t.hidden} onChange={(e) => change({ hidden: e.target.checked })} /> Hidden</label>
          <Button variant="ghost" size="sm" onClick={() => update({ tests: value.tests.filter((_, i) => i !== index) })}>Remove case</Button>
        </div>
      </fieldset>;
    })}
    <Button className="justify-self-start" variant="secondary" disabled={value.tests.length >= 30}
      onClick={() => update({ tests: [...value.tests, { input: "[]", expected: "null", hidden: true, points: 1 }] })}>Add case</Button>
  </section>;
}
