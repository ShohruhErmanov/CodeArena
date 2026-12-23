/** Small drawing kit for the pictures on screens and boards. Everything is drawn on one canvas per room. */
export type Ctx = CanvasRenderingContext2D;

export interface Tile {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const ATLAS = 2048;
const SANS = "'Chakra Petch', 'Segoe UI', system-ui, sans-serif";
export const sans = (size: number, weight = 600) => `${weight} ${size}px ${SANS}`;
export const mono = (size: number, weight = 500) => `${weight} ${size}px 'JetBrains Mono', ui-monospace, Menlo, monospace`;

/** Draws into a tile with its own origin, clipped to it. */
export function inTile(ctx: Ctx, t: Tile, draw: (w: number, h: number) => void): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(t.x, t.y, t.w, t.h);
  ctx.clip();
  ctx.translate(t.x, t.y);
  ctx.textBaseline = "alphabetic";
  draw(t.w, t.h);
  ctx.restore();
}

export function fill(ctx: Ctx, color: string, w: number, h: number): void {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
}

export function box(ctx: Ctx, x: number, y: number, w: number, h: number, options: { fill?: string; stroke?: string; radius?: number; width?: number }): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, options.radius ?? 10);
  if (options.fill) {
    ctx.fillStyle = options.fill;
    ctx.fill();
  }
  if (options.stroke) {
    ctx.strokeStyle = options.stroke;
    ctx.lineWidth = options.width ?? 3;
    ctx.stroke();
  }
}

export function text(ctx: Ctx, value: string, x: number, y: number, color: string, font: string, align: CanvasTextAlign = "left"): void {
  ctx.fillStyle = color;
  ctx.font = font;
  ctx.textAlign = align;
  ctx.fillText(value, x, y);
}

export function arrow(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, width = 4): void {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const head = width * 3.2;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - Math.cos(angle) * head, y2 - Math.sin(angle) * head);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(angle - 0.45) * head, y2 - Math.sin(angle - 0.45) * head);
  ctx.lineTo(x2 - Math.cos(angle + 0.45) * head, y2 - Math.sin(angle + 0.45) * head);
  ctx.fill();
}

export interface CodeTheme {
  background: string;
  bar: string;
  text: string;
  keyword: string;
  string: string;
  comment: string;
  call: string;
  gutter: string;
}

const TOKEN = /(\/\/.*$)|("[^"]*"|`[^`]*`|'[^']*')|\b(import|from|const|let|await|async|return|if|else|new|export|function|for|of|try|catch|throw|default)\b|([A-Za-z_$][\w$]*)(?=\()|([^"'`/A-Za-z_$]+|[A-Za-z_$][\w$]*|.)/g;

/** An editor window: a tab bar, line numbers and coloured code. */
export function code(ctx: Ctx, w: number, h: number, theme: CodeTheme, file: string, lines: readonly string[], size = 17): void {
  fill(ctx, theme.background, w, h);
  ctx.fillStyle = theme.bar;
  ctx.fillRect(0, 0, w, 30);
  ctx.fillStyle = theme.background;
  ctx.fillRect(12, 5, 24 + file.length * 9.5, 25);
  text(ctx, file, 24, 23, theme.text, mono(15));
  ctx.font = mono(size);
  ctx.textAlign = "left";
  const step = ctx.measureText("m").width;
  lines.forEach((line, i) => {
    const y = 56 + i * size * 1.38;
    ctx.fillStyle = theme.gutter;
    ctx.fillText(String(i + 1).padStart(2), 10, y);
    let column = 0;
    for (const match of line.matchAll(TOKEN)) {
      const [token, comment, string, keyword, call] = match;
      ctx.fillStyle = comment ? theme.comment : string ? theme.string : keyword ? theme.keyword : call ? theme.call : theme.text;
      ctx.fillText(token, 48 + column * step, y);
      column += token.length;
    }
  });
}

/** A line chart under a title. */
export function chart(ctx: Ctx, x: number, y: number, w: number, h: number, values: readonly number[], color: string, grid: string): void {
  ctx.strokeStyle = grid;
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x, y + (h * i) / 3);
    ctx.lineTo(x + w, y + (h * i) / 3);
    ctx.stroke();
  }
  ctx.beginPath();
  values.forEach((v, i) => ctx.lineTo(x + (w * i) / (values.length - 1), y + h * (1 - v)));
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = color;
  ctx.fill();
  ctx.globalAlpha = 1;
}
