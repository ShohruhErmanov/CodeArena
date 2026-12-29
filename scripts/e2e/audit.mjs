// Reads a page as a keyboard and a screen reader would, and measures its colours. No package: it checks what can be computed
// (names, headings, contrast, size of targets, overflow, visible focus, language). It does not replace a test with a screen reader.

/** Runs in the page. */
const CHECK = `(() => {
  const out = [];
  const say = (rule, el, more = "") => out.push(rule + ": " + (el ? el.tagName.toLowerCase() + " “" + (__e2e.name(el) || el.className?.toString().slice(0, 60)).slice(0, 70) + "”" : "") + (more ? " " + more : ""));
  const seen = (el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== "hidden" && s.opacity !== "0" && !el.closest("[aria-hidden=true], [inert], .monaco-editor, .sr-only"); };
  for (const el of document.querySelectorAll("button, a[href], input, select, textarea, [role=button], [role=tab]")) if (seen(el) && !__e2e.name(el) && !el.placeholder) say("no name", el, el.outerHTML.slice(0, 120));
  for (const el of document.querySelectorAll("img:not([alt]), [role=img]:not([aria-label]):not([aria-labelledby])")) say("no alternative text", el);
  const ids = [...document.querySelectorAll("[id]")].map((e) => e.id);
  for (const id of new Set(ids.filter((x, i) => ids.indexOf(x) !== i))) say("id used twice", null, id);
  const main = document.querySelectorAll("main");
  if (main.length !== 1) say("main landmarks", null, String(main.length));
  const heads = [...document.querySelectorAll("h1, h2, h3, h4, h5, h6")].filter((h) => !h.closest("[aria-hidden=true]"));
  if (heads.filter((h) => h.tagName === "H1").length !== 1) say("first-level headings", null, String(heads.filter((h) => h.tagName === "H1").length));
  heads.reduce((last, h) => { const level = Number(h.tagName[1]); if (level > last + 1) say("heading level skipped", h, "from " + last); return level; }, 0);
  const names = {};
  for (const el of document.querySelectorAll("main button")) if (seen(el)) (names[__e2e.name(el)] ??= []).push(el);
  for (const [name, list] of Object.entries(names)) if (list.length > 1) say("one name for several buttons", null, "“" + name + "” × " + list.length);

  const context = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  const rgba = (color) => { context.clearRect(0, 0, 1, 1); context.fillStyle = color; context.fillRect(0, 0, 1, 1); const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data; return [r, g, b, a / 255]; };
  const over = (top, under) => top.slice(0, 3).map((c, i) => c * top[3] + under[i] * (1 - top[3]));
  const light = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const behind = (el) => { const layers = []; for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundImage !== "none") return null; const c = rgba(s.backgroundColor); if (c[3] > 0) layers.push(c); if (c[3] === 1) break; } return layers.reverse().reduce((under, c) => over(c, under), rgba(getComputedStyle(document.body).backgroundColor).slice(0, 3)); };
  const told = new Set();
  let texts = 0;
  for (const el of document.querySelectorAll("body *")) {
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || !seen(el) || el.closest("option, script, style, canvas") || el.disabled || el.closest("button:disabled")) continue;
    const s = getComputedStyle(el), ground = behind(el);
    if (!ground) continue;
    texts += 1;
    let opacity = 1; for (let e = el; e; e = e.parentElement) opacity *= Number(getComputedStyle(e).opacity);
    const ink = rgba(s.color); ink[3] *= opacity;
    const [a, b] = [light(over(ink, ground)), light(ground)].sort((x, y) => y - x);
    const ratio = (a + 0.05) / (b + 0.05), size = parseFloat(s.fontSize), large = size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700);
    const key = s.color + ground + size;
    if (ratio < (large ? 3 : 4.5) && !told.has(key)) { told.add(key); say("contrast", null, ratio.toFixed(2) + " “" + el.textContent.trim().slice(0, 50) + "” " + size + "px"); }
  }
  for (const el of document.querySelectorAll("button, input, select, [role=tab], a[href]")) {
    if (!seen(el) || (el.tagName === "A" && getComputedStyle(el).display === "inline") || (el.labels?.length && ["radio", "checkbox"].includes(el.type))) continue;
    const r = el.getBoundingClientRect();
    // Small is fine where a circle of 24 px around it meets no other target (WCAG 2.5.8, spacing).
    const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
    const crowded = () => [...document.querySelectorAll("button, input, select, [role=tab], a[href]")].some((o) => { if (o === el || !seen(o)) return false; const b = o.getBoundingClientRect(); return Math.hypot(Math.max(b.left - x, 0, x - b.right), Math.max(b.top - y, 0, y - b.bottom)) < 12; });
    if ((r.width < 24 || r.height < 24) && crowded()) say("target under 24 px", el, Math.round(r.width) + "×" + Math.round(r.height));
  }
  const wide = document.documentElement.scrollWidth - innerWidth, inner = [...document.querySelectorAll("main, main *")].filter((el) => el.scrollWidth > el.clientWidth + 2 && ["auto", "scroll"].includes(getComputedStyle(el).overflowX) && !el.closest("pre, .monaco-editor") && !el.matches("pre, textarea, input, table, nav, [role=tablist]"));
  if (wide > 1) say("page wider than the window", null, wide + " px");
  for (const el of inner) {
    const edge = el.getBoundingClientRect().left + el.clientWidth;
    const cause = [...el.querySelectorAll("*")].filter((c) => c.getBoundingClientRect().right > edge + 1 && !c.closest(".sr-only")).at(-1);
    say("scrolls sideways", el, el.scrollWidth + " in " + el.clientWidth + (cause ? ", because of " + cause.outerHTML.slice(0, 160) : ""));
  }
  // The measuring itself: grey on black has to be found.
  if (light(over([119, 119, 119, 1], [0, 0, 0])) > 0.19 || light([255, 255, 255]) < 0.99) say("the colours were not measured", null);
  return { out, texts, title: document.title, lang: document.documentElement.lang };
})()`;

/** Goes through the page with the Tab key: every stop must be seen, and the way must not end in a trap. */
async function keyboard(p, limit = 60) {
  const out = [];
  const stops = new Set();
  await p.evaluate("(document.activeElement?.blur(), window.scrollTo(0, 0), window.getSelection()?.removeAllRanges(), true)");
  let same = 0;
  for (let i = 0; i < limit; i += 1) {
    await p.press("Tab");
    const at = await p.evaluate(`(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      el.dataset.e2eStop ??= String(Math.random());
      const s = getComputedStyle(el), r = el.getBoundingClientRect();
      // Some controls show the ring around their frame (:has(:focus-visible)).
      const ring = (e) => { const o = getComputedStyle(e); return o.outlineStyle !== "none" && parseFloat(o.outlineWidth) > 0; };
      const shown = ring(el) || ring(el.parentElement) || (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || /rgb|oklab|oklch/.test(s.boxShadow.replace(/rgba\\(0, 0, 0, 0\\)[^,]*,?/g, "")) || !!el.closest(".monaco-editor") || el.matches(".sr-only, [type=radio], [type=checkbox]");
      return { id: el.dataset.e2eStop, name: el.tagName.toLowerCase() + " “" + __e2e.name(el).slice(0, 60) + "”", shown, size: r.width * r.height, editor: !!el.closest(".monaco-editor") };
    })()`);
    if (!at) break;
    if (stops.has(at.id)) {
      if (at.editor && ++same > 2) { out.push("Tab stays in the code editor (Ctrl+M leaves)"); break; }
      if (!at.editor) break;
    }
    stops.add(at.id);
    if (!at.shown) out.push(`focus not visible: ${at.name}`);
  }
  return { out, stops: stops.size };
}

/** Words of the page that stand in both languages: names of technology and people belong there, sentences do not. */
const words = (p) => p.evaluate(`(() => {
  const lines = new Set();
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) { const el = walk.currentNode.parentElement; const text = walk.currentNode.textContent.replace(/\\s+/g, " ").trim(); if (text.length > 2 && /[A-Za-z]{3}/.test(text) && !el.closest("script, style, noscript, code, pre, .monaco-editor, [lang]:not(html), select")) lines.add(text); }
  for (const el of document.querySelectorAll("[aria-label], [placeholder], [title]")) if (!el.closest(".monaco-editor")) for (const a of ["aria-label", "placeholder", "title"]) { const text = el.getAttribute(a); if (text && /[A-Za-z]{3}/.test(text)) lines.add("[" + a + "] " + text); }
  return [...lines];
})()`);

const size = (p, width, height) => p.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });

/** Every page in three languages, wide and narrow. Returns what was found, page by page. */
export async function audit(p, pages) {
  const report = [];
  const english = {};
  for (const locale of ["en", "uz", "ru"]) {
    await p.evaluate(`(localStorage.setItem("codearena.locale", ${JSON.stringify(locale)}), true)`);
    for (const page of pages) {
      await size(p, 1280, 800);
      await p.go(page);
      await p.until("the page's content", `!!document.querySelector("main h1, main h2") && !document.querySelector("main [aria-busy=true]")`, 20_000).catch(() => null);
      await p.sleep(700);
      const wide = await p.evaluate(CHECK);
      const found = wide.out;
      if (wide.lang !== locale) found.push(`language of the page is ${wide.lang}`);
      const text = await words(p);
      if (locale === "en") {
        english[page] = new Set(text);
        const way = await keyboard(p);
        found.push(...way.out);
        if (way.stops < 3) found.push(`only ${way.stops} stops for the Tab key`);
      } else {
        const left = text.filter((t) => english[page].has(t));
        if (left.length) found.push(`also in English: ${left.join(" | ")}`);
      }
      await size(p, 360, 740);
      await p.sleep(400);
      const narrow = (await p.evaluate(CHECK)).out.filter((x) => !found.includes(x) && /wider|sideways|target|no name/.test(x));
      report.push({ page, locale, title: wide.title, texts: wide.texts, found, narrow });
      console.log(`${locale} ${page} — ${wide.title} (${wide.texts} texts)${[...found, ...narrow.map((x) => `at 360 px: ${x}`)].map((x) => `\n    ${x}`).join("")}`);
    }
  }
  await size(p, 1440, 900);
  return report;
}
