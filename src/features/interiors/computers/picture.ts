import { SCREENS } from "../screens";
import type { Computer } from "./computers";

const WIDTH = 2048;

let current: { id: string; canvas: HTMLCanvasElement } | null = null;

/**
 * The computer's picture drawn again at the size of a window: the room's shared canvas is far too coarse for that. The
 * scene and the page show the same canvas, so the hand-over between them cannot be seen.
 */
export function computerPicture(computer: Computer): HTMLCanvasElement {
  if (current?.id === computer.id) return current.canvas;
  const { tiles, draw } = SCREENS[computer.interiorId];
  const tile = tiles[computer.tile]!;
  const scale = WIDTH / tile.w;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = Math.round(tile.h * scale);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.setTransform(scale, 0, 0, scale, -tile.x * scale, -tile.y * scale);
    draw(ctx);
  }
  current = { id: computer.id, canvas };
  return canvas;
}

export function releasePicture(): void {
  current = null;
}
