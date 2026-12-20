import ts from "typescript";

/** One mapped position of a compiled line: [column in the compiled line, line in App.jsx], both as the engine counts them. */
export type LineMap = Array<Array<[column: number, line: number]>>;

export type CompileResult = { ok: true; code: string; lines: LineMap } | { ok: false; message: string; line: number };

/**
 * Compiles App.jsx to a CommonJS module, with the compiler and options the server's grader
 * uses (backend/src/modules/practice/react/react-harness.ts). Runs in compile.worker.ts.
 */
export function compileJsx(code: string): CompileResult {
  const result = ts.transpileModule(code, {
    fileName: "App.tsx",
    reportDiagnostics: true,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true, sourceMap: true },
  });
  const problem = (result.diagnostics ?? []).find((d) => d.category === ts.DiagnosticCategory.Error);
  if (problem) {
    const line = problem.file && problem.start !== undefined ? problem.file.getLineAndCharacterOfPosition(problem.start).line + 1 : 1;
    return { ok: false, message: ts.flattenDiagnosticMessageText(problem.messageText, " "), line };
  }
  const { mappings } = JSON.parse(result.sourceMapText ?? '{"mappings":""}') as { mappings: string };
  return { ok: true, code: result.outputText.replace(/^\/\/# sourceMappingURL=.*$/m, ""), lines: decodeLines(mappings) };
}

const BASE64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/** The "mappings" of a source map (base64 VLQ), reduced to what an error line needs. */
export function decodeLines(mappings: string): LineMap {
  let sourceLine = 0;
  return mappings.split(";").map((line) => {
    let column = 0;
    const segments: Array<[number, number]> = [];
    for (const segment of line.split(",")) {
      const fields: number[] = [];
      let value = 0;
      let shift = 0;
      for (const char of segment) {
        const digit = BASE64.indexOf(char);
        value += (digit & 31) << shift;
        if (digit & 32) shift += 5;
        else {
          fields.push(value & 1 ? -(value >> 1) : value >> 1);
          value = shift = 0;
        }
      }
      if (fields.length < 4) continue;
      column += fields[0]!;
      sourceLine += fields[2]!;
      segments.push([column + 1, sourceLine + 1]);
    }
    return segments;
  });
}
