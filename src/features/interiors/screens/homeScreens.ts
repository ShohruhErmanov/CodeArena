import { translate } from "@/i18n";
import { arrow, box, fill, inTile, sans, text, type Ctx, type Tile } from "./canvas";

export const HOME_TILES: Readonly<Record<string, Tile>> = {
  desktop: { x: 0, y: 0, w: 1024, h: 554 },
  "career-path": { x: 0, y: 576, w: 1024, h: 574 },
  television: { x: 1040, y: 0, w: 1000, h: 564 },
  second: { x: 1040, y: 580, w: 420, h: 738 },
};

const LADDER = ["INTERN", "JUNIOR", "MIDDLE", "SENIOR", "TECH_LEAD"] as const;

/** Only a wallpaper: the programs are real buttons in front of it (career/components/HomeDesktop). */
function desktop(ctx: Ctx, w: number, h: number): void {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#1d3f4a");
  sky.addColorStop(1, "#d59a6a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // Hills at dusk.
  for (const [y, height, colour] of [[330, 60, "#2f5a56"], [390, 46, "#234643"], [450, 34, "#183331"]] as const) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 16) ctx.lineTo(x, y + Math.sin(x / 130 + y) * height * 0.5 + Math.sin(x / 47 + y) * height * 0.18);
    ctx.lineTo(w, h);
    ctx.fill();
  }
  ctx.fillStyle = "rgb(12 26 28 / 0.82)";
  ctx.fillRect(0, h - 44, w, 44);
  text(ctx, "CodeArena", 24, h - 15, "#e8efe9", sans(21));
}

/** The first steps of the career ladder, as a poster. */
function careerPath(ctx: Ctx, w: number, h: number): void {
  fill(ctx, "#f4efe4", w, h);
  text(ctx, translate("career.home.apps.path"), 52, 88, "#2c3a36", sans(48, 700));
  LADDER.forEach((rank, i) => {
    const [x, y] = [52 + i * 192, 430 - i * 76];
    box(ctx, x, y, 176, 72, { fill: ["#cfdcd2", "#a9c4b1", "#7fa58e", "#55836d", "#335f4d"][i], radius: 8 });
    text(ctx, translate(`content.ladder.${rank}`), x + 88, y + 45, i > 2 ? "#ffffff" : "#1f2d28", sans(25), "center");
    if (i > 0) arrow(ctx, x - 40, y + 66, x - 6, y + 34, "#c96f4a", 5);
  });
}

/** Evening on the screen: mountains, a lake and the sun in it. */
function television(ctx: Ctx, w: number, h: number): void {
  const horizon = h * 0.6;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, "#27365c");
  sky.addColorStop(1, "#f0a06a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon);
  const lake = ctx.createLinearGradient(0, horizon, 0, h);
  lake.addColorStop(0, "#c98564");
  lake.addColorStop(1, "#1c2a47");
  ctx.fillStyle = lake;
  ctx.fillRect(0, horizon, w, h - horizon);
  ctx.fillStyle = "#ffe3b0";
  ctx.beginPath();
  ctx.arc(w * 0.62, horizon - 26, 44, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 9; i++) ctx.fillRect(w * 0.62 - 60 + i * 5, horizon + 12 + i * 21, 120 - i * 10, 5);
  for (const [base, height, step, colour] of [[horizon, 190, 190, "#4a4f77"], [horizon, 110, 130, "#2b3154"]] as const) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, base);
    for (let x = 0, i = 0; x <= w + step; x += step / 2, i++) ctx.lineTo(x, i % 2 ? base - height * (0.65 + 0.35 * Math.sin(i * 1.9)) : base - height * 0.25);
    ctx.lineTo(w, base);
    ctx.fill();
  }
}

/** Upright and full of code, as second monitors are. */
function secondMonitor(ctx: Ctx, w: number, h: number): void {
  fill(ctx, "#12181f", w, h);
  const colours = ["#8ecae6", "#e9c46a", "#b8c4ce", "#90be6d", "#f4978e"];
  for (let row = 0; row < 26; row++) {
    text(ctx, String(row + 1), 40, 44 + row * 27, "#4a5663", sans(15, 500), "right");
    let x = 60 + ((row * 7) % 4) * 22;
    for (let word = 0; word < 2 + ((row * 5) % 3); word++) {
      const length = 34 + ((row * 31 + word * 47) % 70);
      if (row % 9 !== 8 && x + length < w - 16) box(ctx, x, 32 + row * 27, length, 11, { fill: colours[(row + word * 2) % colours.length], radius: 4 });
      x += length + 12;
    }
  }
}

export function drawHomeScreens(ctx: Ctx): void {
  inTile(ctx, HOME_TILES.television!, (w, h) => television(ctx, w, h));
  inTile(ctx, HOME_TILES.second!, (w, h) => secondMonitor(ctx, w, h));
  inTile(ctx, HOME_TILES.desktop!, (w, h) => desktop(ctx, w, h));
  inTile(ctx, HOME_TILES["career-path"]!, (w, h) => careerPath(ctx, w, h));
}
