// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from "vitest";
import { FORMS } from "./sandboxDocument";

beforeAll(() => {
  new Function(FORMS)();
});

describe("forms in the preview", () => {
  // The frame has no allow-forms, so the browser itself never sends `submit` there.
  const open = (form: string) => {
    document.body.innerHTML = `<form>${form}</form>`;
    let sent = 0;
    document.querySelector("form")!.addEventListener("submit", (event) => {
      event.preventDefault();
      sent++;
    });
    return () => sent;
  };
  it("tell the page of a submission once, when the fields are valid", () => {
    const sent = open('<input required><button type="button">no</button><button><b>go</b></button>');
    document.querySelector("b")!.click();
    document.querySelector("button")!.click();
    expect(sent()).toBe(0);
    document.querySelector("input")!.value = "x";
    document.querySelector("b")!.click();
    expect(sent()).toBe(1);
    document.querySelector("form")!.requestSubmit();
    expect(sent()).toBe(2);
  });
  it("respects novalidate, a disabled button and a click the page took for itself", () => {
    const sent = open("<input required><button>go</button>");
    const button = document.querySelector("button")!;
    document.querySelector("form")!.noValidate = true;
    button.disabled = true;
    button.click();
    button.disabled = false;
    button.addEventListener("click", (event) => event.preventDefault(), { once: true });
    button.click();
    expect(sent()).toBe(0);
    button.click();
    expect(sent()).toBe(1);
  });
});
