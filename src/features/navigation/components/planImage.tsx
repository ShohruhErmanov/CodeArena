import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { CityPlan } from "@/features/world/components/CityPlan";
import { WORLD_MAP_EXTENT } from "@/features/world/config/mapStyle";
import { OpenPlan } from "@/features/world/openworld/components/OpenPlan";

const NS = "http://www.w3.org/2000/svg";
const nothing = () => {};

export interface PlanImage {
  canvas: HTMLCanvasElement;
  /** Pixels per metre. The middle of the picture is the middle of the world. */
  scale: number;
}
let cached: { scale: number; image: Promise<PlanImage> } | null = null;

/** Colours of the page (`var(--primary)`) mean nothing in a picture of its own: replaced by their values. */
function withColours(markup: string): string {
  const style = getComputedStyle(document.documentElement);
  return markup.replace(/var\((--[\w-]+)\)/g, (_, name: string) => style.getPropertyValue(name).trim());
}

async function paint(scale: number): Promise<PlanImage> {
  const size = Math.round(WORLD_MAP_EXTENT * 2 * scale);
  const svg = document.createElementNS(NS, "svg");
  const root = createRoot(svg);
  flushSync(() => root.render(<><OpenPlan /><CityPlan onLesson={nothing} /></>));
  const e = WORLD_MAP_EXTENT;
  const markup = `<svg xmlns="${NS}" width="${size}" height="${size}" viewBox="${-e} ${-e} ${e * 2} ${e * 2}">${withColours(svg.innerHTML)}</svg>`;
  root.unmount();
  const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
  try {
    const picture = new Image();
    picture.src = url;
    await picture.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    // The plan is made for a large, dark page; a small map over a bright street needs more light.
    ctx.filter = "brightness(1.5) saturate(1.15)";
    ctx.drawImage(picture, 0, 0, size, size);
    return { canvas, scale };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** The plan of the full map, painted once. The mini-map then only moves and turns this picture. */
export function planImage(scale: number): Promise<PlanImage> {
  if (cached?.scale !== scale) {
    const image = paint(scale);
    cached = { scale, image };
    // A failed attempt is not remembered.
    image.catch(() => (cached = null));
  }
  return cached!.image;
}
