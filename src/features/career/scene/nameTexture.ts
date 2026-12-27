import { CanvasTexture, SRGBColorSpace } from "three";

/** Pixels. */
export const LABEL = { width: 1024, height: 224 } as const;

/**
 * Name and level on one picture. Drawn by the browser with its own fonts, so a name in any script needs no font file.
 * Null where there is no canvas.
 */
export function nameTexture(name: string, level: string): CanvasTexture | null {
  const canvas = document.createElement("canvas");
  canvas.width = LABEL.width;
  canvas.height = LABEL.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  const line = (text: string, y: number, size: number, weight: number, colour: string) => {
    let font = size;
    do ctx.font = `${weight} ${font}px system-ui, sans-serif`;
    while (ctx.measureText(text).width > LABEL.width - 40 && (font -= 4) > 28);
    ctx.lineWidth = font / 5;
    ctx.strokeStyle = "rgb(8 12 26 / 0.85)";
    ctx.strokeText(text, LABEL.width / 2, y, LABEL.width - 20);
    ctx.fillStyle = colour;
    ctx.fillText(text, LABEL.width / 2, y, LABEL.width - 20);
  };
  line(name, 96, 88, 700, "#ffffff");
  line(level, 186, 62, 600, "#c9b8ff");
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
