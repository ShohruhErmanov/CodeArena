import { jsxRanges } from "./jsxTools";
import { monaco } from "./monacoSetup";
import ROUTER_TYPES from "./routerTypes.txt?raw";
import "./reactMode.css";

/**
 * React support for App.jsx in Monaco: JSX syntax, and completions and parameter help from
 * React's own type definitions. The JavaScript defaults are global in Monaco, so this is
 * switched on while a React challenge is open and fully undone afterwards.
 */
const TYPE_FILES = {
  "@types/react/index.d.ts": () => import("../../../../node_modules/@types/react/index.d.ts?raw"),
  "@types/react/global.d.ts": () => import("../../../../node_modules/@types/react/global.d.ts?raw"),
  "@types/react/jsx-runtime.d.ts": () => import("../../../../node_modules/@types/react/jsx-runtime.d.ts?raw"),
  "@types/react-dom/index.d.ts": () => import("../../../../node_modules/@types/react-dom/index.d.ts?raw"),
  "@types/react-dom/client.d.ts": () => import("../../../../node_modules/@types/react-dom/client.d.ts?raw"),
  "csstype/index.d.ts": () => import("../../../../node_modules/csstype/index.d.ts?raw"),
};

/** Returns the function that restores plain JavaScript. */
export function enterReactMode(): () => void {
  const defaults = monaco.typescript.javascriptDefaults;
  const plain = defaults.getCompilerOptions();
  const libraries: monaco.IDisposable[] = [];
  let left = false;
  const add = (name: string, content: string) => libraries.push(defaults.addExtraLib(content, `file:///node_modules/${name}`));

  defaults.setCompilerOptions({
    ...plain,
    jsx: monaco.typescript.JsxEmit.ReactJSX,
    module: monaco.typescript.ModuleKind.ESNext,
    moduleResolution: monaco.typescript.ModuleResolutionKind.NodeJs,
    allowSyntheticDefaultImports: true,
  });
  add("@types/codearena-router/index.d.ts", ROUTER_TYPES);
  for (const [name, load] of Object.entries(TYPE_FILES)) {
    load()
      .then(({ default: content }) => {
        if (!left) add(name, content);
      })
      // Without the types the editor only loses some completions.
      .catch((error: unknown) => console.warn("Could not load editor types", name, error));
  }
  return () => {
    left = true;
    libraries.forEach((library) => library.dispose());
    defaults.setCompilerOptions(plain);
  };
}

const CLASS = { tag: "codearena-jsx-tag", attribute: "codearena-jsx-attribute" } as const;

/** Colors the JSX tags and attributes of an editor, and keeps them up to date. */
export function highlightJsx(editor: monaco.editor.IStandaloneCodeEditor) {
  const decorations = editor.createDecorationsCollection();
  const update = () => {
    const model = editor.getModel();
    if (!model) return;
    decorations.set(
      jsxRanges(model.getValue()).map(({ kind, start, end }) => ({
        range: monaco.Range.fromPositions(model.getPositionAt(start), model.getPositionAt(end)),
        options: { inlineClassName: CLASS[kind] },
      })),
    );
  };
  let frame = 0;
  editor.onDidChangeModelContent(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(update);
  });
  editor.onDidDispose(() => cancelAnimationFrame(frame));
  update();
}
