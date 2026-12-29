// A player at the keyboard: finds what is written on the screen and clicks, types and presses keys through Chrome itself.
// Nothing here calls the API or changes the page's state; what a person could not do, this cannot do either (see `stand`).
import { mkdirSync, writeFileSync } from "node:fs";
import { launch, sleep } from "../perf/browser.mjs";

/** Runs in the page: elements by role and by the name a screen reader would say. */
const FINDER = `window.__e2e ??= (() => {
  const ROLES = {
    button: "button, [role=button]", link: "a[href]", tab: "[role=tab]", radio: "input[type=radio]", checkbox: "input[type=checkbox]", field: "input:not([type=radio]):not([type=checkbox]), textarea, select",
  };
  const text = (el) => (el?.textContent ?? "").replace(/\\s+/g, " ").trim();
  const name = (el) => {
    const by = el.getAttribute("aria-labelledby");
    if (by) return by.split(/\\s+/).map((id) => text(document.getElementById(id))).join(" ");
    if (el.getAttribute("aria-label")) return el.getAttribute("aria-label").trim();
    if (el.labels?.length) return [...el.labels].map(text).join(" ");
    return text(el) || el.getAttribute("title") || "";
  };
  const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && !el.closest("[inert]"); };
  const all = (role) => [...document.querySelectorAll(ROLES[role] ?? role)].filter((el) => visible(el) || (role === "radio" || role === "checkbox"));
  const fits = (said, wanted, exact) => exact ? said === wanted : said.toLowerCase().includes(wanted.toLowerCase());
  const find = (role, wanted, { exact = false, nth = 0, enabled = true } = {}) => all(role).filter((el) => fits(name(el), wanted, exact) && !(enabled && el.disabled)).at(nth) ?? null;
  return { find, name, all, text };
})()`;

const KEYS = { Enter: ["Enter", 13], Escape: ["Escape", 27], Tab: ["Tab", 9], " ": ["Space", 32] };

export async function openPlayer({ url, width = 1440, height = 900, shots = null, locale = null }) {
  const browser = await launch({ width, height });
  const { send, on, evaluate: raw } = browser;
  const problems = [];
  on("Runtime.exceptionThrown", ({ exceptionDetails: e }) => problems.push(`exception: ${e.exception?.description ?? e.text}`));
  on("Runtime.consoleAPICalled", ({ type, args }) => type === "error" && problems.push(`console: ${args.map((a) => a.value ?? a.description).join(" ").slice(0, 400)}`));
  on("Network.responseReceived", ({ response }) => response.status >= 500 && problems.push(`${response.status} ${response.url}`));
  for (const domain of ["Page", "Runtime", "Network"]) await send(`${domain}.enable`);
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  await send("Emulation.setFocusEmulationEnabled", { enabled: true });
  if (locale) await send("Page.addScriptToEvaluateOnNewDocument", { source: `localStorage.getItem("codearena.locale") ?? localStorage.setItem("codearena.locale", ${JSON.stringify(locale)})` });
  if (shots) mkdirSync(shots, { recursive: true });

  const evaluate = (expression) => raw(`(async () => { ${FINDER}; return (${expression}); })()`);
  const q = JSON.stringify;
  async function until(what, expression, timeout = 30_000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      const value = await evaluate(expression).catch((e) => (/context|navigat/i.test(e.message) ? null : Promise.reject(e)));
      if (value) return value;
      await sleep(80);
    }
    throw new Error(`Waited ${timeout / 1000} s for ${what}\n${await player.look()}`);
  }
  async function press(key, modifiers = 0) {
    await keyDown(key, modifiers);
    await sleep(40);
    await keyUp(key, modifiers);
  }
  const describe = (key) => {
    const [code, windowsVirtualKeyCode] = KEYS[key] ?? [`Key${key.toUpperCase()}`, key.toUpperCase().charCodeAt(0)];
    return { key, code, windowsVirtualKeyCode };
  };
  const keyDown = (key, modifiers = 0) => send("Input.dispatchKeyEvent", { type: key === "Enter" ? "keyDown" : "rawKeyDown", modifiers, ...describe(key), ...(key === "Enter" ? { text: "\r" } : {}) });
  const keyUp = (key, modifiers = 0) => send("Input.dispatchKeyEvent", { type: "keyUp", modifiers, ...describe(key) });
  async function clickAt(x, y) {
    for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: type === "mouseMoved" ? "none" : "left", clickCount: type === "mouseMoved" ? 0 : 1 });
  }

  const player = {
    url, problems, evaluate, until, sleep, press, keyDown, keyUp, clickAt, send,
    async go(path) {
      await send("Page.navigate", { url: `${url}${path}` });
      await until("the page", "document.readyState === 'complete' && !!document.querySelector('#root > *')");
    },
    /** Words anywhere on the page. */
    sees: (words, timeout) => until(`“${words}”`, `document.body.innerText.includes(${q(words)})`, timeout),
    has: (role, name, options = {}) => evaluate(`!!__e2e.find(${q(role)}, ${q(name)}, ${q(options)})`),
    /** Moves the mouse there and clicks. Something lying over it takes the click, as it would from a person: that is an error here. */
    async click(role, name, { timeout, ...options } = {}) {
      await until(`the ${role} “${name}”`, `!!__e2e.find(${q(role)}, ${q(name)}, ${q(options)})`, timeout);
      const spot = await evaluate(`(() => {
        let el = __e2e.find(${q(role)}, ${q(name)}, ${q(options)});
        if (${role === "radio" || role === "checkbox"} && el.labels?.length) el = el.labels[0];
        el.scrollIntoView({ block: "center", behavior: "instant" });
        const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        const top = document.elementFromPoint(x, y);
        return { x, y, covered: el.contains(top) || top?.contains(el) ? null : top?.outerHTML.slice(0, 200) ?? "outside the window" };
      })()`);
      if (spot.covered) throw new Error(`The ${role} “${name}” is covered by ${spot.covered}`);
      await clickAt(spot.x, spot.y);
      await sleep(120);
    },
    /** Clicks the label of an answer; the answers of a list have a group and a value. */
    async pick(group, value) {
      const label = `[...document.querySelectorAll("input[type=radio], input[type=checkbox]")].find((i) => i.name === ${q(group)} && i.value === ${q(String(value))})?.closest("label")`;
      await until(`the answer ${value} of ${group}`, `!!${label}`);
      const { x, y } = await evaluate(`(() => { const el = ${label}; el.scrollIntoView({ block: "center", behavior: "instant" }); const r = el.getBoundingClientRect(); return { x: r.left + 20, y: r.top + r.height / 2 }; })()`);
      await clickAt(x, y);
      await sleep(60);
    },
    async type(name, value, options = {}) {
      await player.click("field", name, options);
      await press("a", 2);
      await send("Input.insertText", { text: value });
      await sleep(60);
    },
    /** Chooses from a list, as the keyboard would. */
    async choose(name, value) {
      await until(`the list “${name}”`, `!!__e2e.find("select", ${q(name)})`);
      await evaluate(`(() => { const el = __e2e.find("select", ${q(name)}); el.focus(); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(el, ${q(value)}); el.dispatchEvent(new Event("change", { bubbles: true })); })()`);
    },
    /** Puts text into the code editor: click, select all, paste. Typing would meet the editor's own brackets and quotes; the computer's clipboard is not touched. */
    async write(code) {
      await until("the code editor", "!!document.querySelector('.monaco-editor .view-lines')", 60_000);
      const { x, y } = await evaluate("(() => { const el = [...document.querySelectorAll('.monaco-editor')].find((e) => e.getBoundingClientRect().height > 100); el.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 60 }; })()");
      await clickAt(x, y);
      await sleep(150);
      await press("a", 2);
      await evaluate(`(() => { const data = new DataTransfer(); data.setData("text/plain", ${q(code)}); document.activeElement.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true })); })()`);
      await sleep(300);
    },
    /** What stands on the page now, for error messages. */
    look: () => evaluate("location.pathname + '\\n' + (document.querySelector('[role=dialog]') ?? (location.pathname === '/' ? null : document.querySelector('main')))?.innerText.slice(0, 3500) + '\\n--- ' + ['button', 'link', 'field', 'radio'].map((r) => r + ': ' + __e2e.all(r).slice(0, 40).map((e) => (e.disabled ? '(off) ' : '') + __e2e.name(e).slice(0, 60)).join(' | ')).join('\\n--- ')"),
    async shot(name) {
      if (!shots) return;
      writeFileSync(`${shots}/${name}.jpg`, Buffer.from((await send("Page.captureScreenshot", { format: "jpeg", quality: 70 })).data, "base64"));
    },
    /** Puts the player somewhere in the city, instead of minutes of walking. The one shortcut of the journey; what follows there is done with keys. */
    stand: (x, z, yaw = 0) => evaluate(`(() => { const r = __codearena.runtime; Object.assign(r.character, { x: ${x}, z: ${z}, yaw: ${yaw}, vx: 0, vz: 0, y: 0 }); r.cameraYaw = ${yaw} + Math.PI; return true; })()`),
    spot: () => evaluate("(() => { const c = __codearena.runtime.character; return { x: c.x, y: c.y, z: c.z }; })()"),
    close: browser.close,
  };
  return player;
}
