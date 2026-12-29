// What a player does on the pages, step by step. The right answers come from the seed and the tests' reference solutions,
// as a player would know them; every one of them goes in through the page.

/** The number of the right option, the lines or the order, of one question of a talk. */
const right = ({ ask }) => (ask.type === "say" ? ask.options.findIndex((o) => o.points === 2) : ask.type === "line" ? ask.answer[0] : ask.answer);

/** Answers every question of a talk; `find` gives a question's own record by its code. */
export async function talk(p, find, finish) {
  for (;;) {
    const at = await p.until("a question", `(() => { const input = document.querySelector("main input[type=radio]"); const order = document.querySelector("main ol button[aria-label]"); return input ? { code: input.name } : order ? { items: [...order.closest("ol").children].map((li) => li.children[1].textContent) } : null; })()`);
    const question = at.code ? find(at.code) : find(null, at.items);
    if (!question) throw new Error(`No answer for ${JSON.stringify(at)}`);
    const answer = right(question);
    if (at.code) {
      await clickOption(p, at.code, answer);
    } else {
      const items = question.ask.items.map((item) => item.en ?? item);
      // Moves each one up to its place, as a person does with the arrows.
      for (const [place, index] of answer.entries()) {
        for (;;) {
          const now = await p.evaluate(`[...document.querySelectorAll("main ol button[aria-label]")][0].closest("ol").innerText.split("\\n").map((s) => s.trim()).filter((s) => s && !/^\\d+$/.test(s))`);
          const stands = now.indexOf(items[index]);
          if (stands < 0) throw new Error(`“${items[index]}” is not in ${now}`);
          if (stands === place) break;
          await p.click("main ol button[aria-label]", items[index], { nth: 0 });
        }
      }
      if (await p.has("button", "This order is right")) await p.click("button", "This order is right");
    }
    if (await p.has("button", "Next", { exact: true })) await p.click("button", "Next", { exact: true });
    else return p.click("button", finish);
    await p.sleep(150);
  }
}

async function clickOption(p, group, index) {
  const spot = await p.evaluate(`(() => {
    const input = [...document.querySelectorAll("main input[type=radio]")].filter((i) => i.name === ${JSON.stringify(group)})[${index}];
    const label = input.closest("label");
    label.scrollIntoView({ block: "center", behavior: "instant" });
    const r = label.getBoundingClientRect();
    return { x: r.left + 30, y: r.top + r.height / 2 };
  })()`);
  await p.clickAt(spot.x, spot.y);
  await p.sleep(80);
}

/** The rest of the first day at the page: calls, papers, questions. */
export async function firstDay(p, find) {
  for (let i = 0; i < 24; i += 1) {
    await p.sleep(700);
    if (await p.has("button", "Finish the first day")) return p.click("button", "Finish the first day");
    if (await p.has("button", "Start the video call")) await p.click("button", "Start the video call");
    else if (await p.has("button", "I have read it")) await p.click("button", "I have read it");
    else if (await p.evaluate(`!!document.querySelector("main input[type=radio], main ol button[aria-label]")`)) await talk(p, find, "Check my answers");
    else await p.click("button", "Go on", { exact: true });
  }
  throw new Error(`The first day does not end\n${await p.look()}`);
}

/** Writes the files of a ticket and sends them; the state the page shows afterwards. */
export async function send(p, files, title) {
  for (const [i, code] of files.entries()) {
    if (files.length > 1) {
      await p.evaluate(`(document.querySelectorAll("main button[aria-pressed]")[${i}].scrollIntoView({ block: "center", behavior: "instant" }), true)`);
      const { x, y } = await p.evaluate(`(() => { const r = document.querySelectorAll("main button[aria-pressed]")[${i}].getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
      await p.clickAt(x, y);
      await p.sleep(400);
    }
    await p.write(code);
  }
  await p.type("Title", title);
  await p.click("button", (await p.has("button", "Send again")) ? "Send again" : "Send for review");
  await p.sleep(500);
  await p.until("the end of the checks", `!document.querySelector("main [aria-busy=true]")`, 120_000);
  await p.sleep(500);
  return p.evaluate(`document.querySelector("main h1").innerText`);
}
