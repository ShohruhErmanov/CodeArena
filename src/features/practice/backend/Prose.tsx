import { instructionBlocks } from "../model";

/** Study text: plain paragraphs, with lines starting with "- " as a bullet list (same rule as instructions). */
export function Prose({ text }: { text: string }) {
  return (
    <>
      {instructionBlocks(text).map((block, index) =>
        block.kind === "text" ? (
          <p key={index}>{block.text}</p>
        ) : (
          <ul key={index} className="grid list-disc gap-1 pl-5">
            {block.items.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        ),
      )}
    </>
  );
}

/** Code is shown, never run: a plain, scrollable block. */
export function CodeBlock({ code, label }: { code: string; label?: string }) {
  return (
    <pre aria-label={label} tabIndex={0} className="overflow-x-auto rounded-lg border border-line bg-[#0b1222] p-3 font-mono text-[13px] leading-relaxed text-foreground/90">
      <code>{code}</code>
    </pre>
  );
}
