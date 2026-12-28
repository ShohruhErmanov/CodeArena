import { translate } from "@/i18n";
import { arrow, box, fill, inTile, sans, text, type Ctx, type Tile } from "./canvas";

export const HOME_TILES: Readonly<Record<string, Tile>> = {
  desktop: { x: 0, y: 0, w: 1024, h: 554 },
  "career-path": { x: 0, y: 576, w: 1024, h: 574 },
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

export function drawHomeScreens(ctx: Ctx): void {
  inTile(ctx, HOME_TILES.desktop!, (w, h) => desktop(ctx, w, h));
  inTile(ctx, HOME_TILES["career-path"]!, (w, h) => careerPath(ctx, w, h));
}
