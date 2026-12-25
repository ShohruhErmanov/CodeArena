// Runs in the page before any of its scripts: notes when things happen and what each frame did.
(() => {
  const now = () => performance.now();
  const perf = {
    marks: {},
    longTasks: [],
    /** Texture uploads that took more than 4 ms: when, how long, width x height; and how many there were of each size. */
    slowUploads: [],
    sizes: {},
    frames: [],
    // Work that stalls the graphics driver, added up until the next frame reads it.
    slowPrograms: [],
    work: { programs: 0, textures: 0, uploadMs: 0, linkMs: 0, bufferMB: 0, draws: 0, cpuMs: 0 },
    totals: { programs: 0, textures: 0, bufferMB: 0 },
    live: { buffers: 0, textures: 0, programs: 0, contexts: 0 },
    recording: false,
  };
  window.__perf = perf;
  const mark = (name) => (perf.marks[name] ??= now());
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) perf.longTasks.push([e.startTime, e.duration]);
  }).observe({ type: "longtask", buffered: true });
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) perf.marks[e.name] = e.startTime;
  }).observe({ type: "paint", buffered: true });

  const gl = WebGL2RenderingContext.prototype;
  const wrap = (name, note) => {
    const original = gl[name];
    gl[name] = function (...args) {
      const start = now();
      const result = original.apply(this, args);
      note(now() - start, args, result, this);
      return result;
    };
  };
  const upload = (ms, args = []) => {
    const image = args.at(-1);
    const size = args.length > 7 ? `${args[4]}x${args[5]}` : image?.width ? `${image.constructor.name} ${image.width}x${image.height}` : "mipmaps";
    if (ms <= 4) perf.sizes[size] = (perf.sizes[size] ?? 0) + 1;
    if (ms > 4 && perf.slowUploads.length < 200) perf.slowUploads.push([Math.round(now()), Math.round(ms), size]);
    perf.work.textures += 1;
    perf.totals.textures += 1;
    perf.work.uploadMs += ms;
  };
  wrap("linkProgram", (ms) => {
    perf.work.programs += 1;
    perf.totals.programs += 1;
    perf.work.linkMs += ms;
  });
  // Where the driver really waits for a program that is not compiled yet.
  for (const name of ["getProgramParameter", "getProgramInfoLog", "getActiveUniform", "getUniformLocation"]) {
    wrap(name, (ms, args, _, context) => {
      perf.work.linkMs += ms;
      // The page waited for the driver: which shader was it, and who asked?
      if (ms > 20) perf.slowPrograms.push([now(), ms, ...context.getAttachedShaders(args[0]).map((s) => (/#define SHADER_(?:NAME|TYPE) .*/.exec(context.getShaderSource(s)) ?? ["unnamed"])[0]), new Error().stack.split("\n").slice(2, 14).map((l) => l.trim().split(" ")[1]).join(" < ")]);
    });
  }
  for (const name of ["texImage2D", "texSubImage2D", "texSubImage3D", "compressedTexSubImage2D", "generateMipmap"]) wrap(name, upload);
  wrap("bufferData", (ms, args) => {
    const mb = (args[1]?.byteLength ?? args[1] ?? 0) / 1048576;
    perf.work.bufferMB += mb;
    perf.totals.bufferMB += mb;
    perf.work.uploadMs += ms;
  });
  for (const [make, drop, kind] of [["createBuffer", "deleteBuffer", "buffers"], ["createTexture", "deleteTexture", "textures"], ["createProgram", "deleteProgram", "programs"]]) {
    wrap(make, () => (perf.live[kind] += 1));
    wrap(drop, (_, args) => args[0] && (perf.live[kind] -= 1));
  }
  // Draw calls are counted, not timed: there are thousands.
  for (const name of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) {
    const original = gl[name];
    gl[name] = function (a, b, c, d, e) {
      if (perf.work.draws === 0) mark("firstDraw");
      perf.work.draws += 1;
      return original.call(this, a, b, c, d, e);
    };
  }
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const context = getContext.call(this, type, ...rest);
    if (type === "webgl2" && context && !context.__seen) {
      context.__seen = true;
      perf.live.contexts += 1;
    }
    return context;
  };

  // How long the page itself works on a frame, whatever the screen and the graphics card make of it.
  const nextFrame = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) =>
    nextFrame((time) => {
      const start = now();
      callback(time);
      perf.work.cpuMs += now() - start;
    });

  let last = 0;
  const tick = (time) => {
    requestAnimationFrame(tick);
    const root = document.getElementById("root");
    if (!perf.marks.firstUi && root?.childElementCount && document.body.innerText.trim()) mark("firstUi");
    if (!perf.marks.canvas && document.querySelector("canvas[role=img]")) mark("canvas");
    // The loading screen has a progress bar; the city is open for the player once it fades.
    const covered = document.querySelector("main [role=progressbar]")?.closest("[aria-hidden]")?.getAttribute("aria-hidden") === "false";
    if (perf.marks.firstDraw && !covered && document.querySelector("canvas[role=img]")) mark("cityVisible");
    if (perf.recording && last) perf.frames.push([time, time - last, { ...perf.work }]);
    last = time;
    perf.work = { programs: 0, textures: 0, uploadMs: 0, linkMs: 0, bufferMB: 0, draws: 0, cpuMs: 0 };
  };
  requestAnimationFrame(tick);
})();
