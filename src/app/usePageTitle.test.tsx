// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { usePageTitle } from "./usePageTitle";

function Page({ path, heading }: { path: string; heading: string | null }) {
  usePageTitle(path);
  return <main>{heading && <h1>{heading}</h1>}</main>;
}

let host: HTMLDivElement;
let root: Root;
const show = (path: string, heading: string | null) => act(async () => root.render(<Page path={path} heading={heading} />));

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

it("names a page by its first heading, also when that comes later or changes its language", async () => {
  await show("/career/pay", null);
  expect(document.title).toBe("CodeArena");
  await show("/career/pay", "Your payslips");
  expect(document.title).toBe("Your payslips · CodeArena");
  await show("/career/pay", "Oylik varaqalaringiz");
  expect(document.title).toBe("Oylik varaqalaringiz · CodeArena");
});

it("calls the city by the name of the app", async () => {
  await show("/work", "The shop front");
  await show("/", "A panel");
  expect(document.title).toBe("CodeArena");
});
