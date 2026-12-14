import { chmodSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { deflateSync } from "node:zlib";

// Loaf Achieved: a tiny flour-dusted robot hoists its first lopsided
// sourdough. Flat storybook shapes rasterised directly (no image
// libraries in the sandbox): warm kitchen, one focal joke — the proud
// squinting face under a loaf that is sliding off its board.
const W = 1024;
const H = 1024;
type RGBA = [number, number, number, number];
const buf = new Uint8Array(W * H * 4);

function blend(x: number, y: number, c: RGBA): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  const a = c[3] / 255;
  buf[i] = Math.round(c[0] * a + buf[i] * (1 - a));
  buf[i + 1] = Math.round(c[1] * a + buf[i + 1] * (1 - a));
  buf[i + 2] = Math.round(c[2] * a + buf[i + 2] * (1 - a));
  buf[i + 3] = 255;
}
const C = (r: number, g: number, b: number, a = 255): RGBA => [r, g, b, a];

function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGBA): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (d <= 1) blend(x, y, c);
    }
}
function rrect(x0: number, y0: number, x1: number, y1: number, r: number, c: RGBA): void {
  for (let y = Math.floor(y0); y <= y1; y++)
    for (let x = Math.floor(x0); x <= x1; x++) {
      const qx = Math.max(x0 + r - x, 0, x - (x1 - r));
      const qy = Math.max(y0 + r - y, 0, y - (y1 - r));
      if (qx * qx + qy * qy <= r * r) blend(x, y, c);
    }
}
function poly(pts: [number, number][], c: RGBA): void {
  const ys = pts.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      if ((ay <= y && by > y) || (by <= y && ay > y))
        xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2)
      for (let x = Math.ceil(xs[i]); x <= xs[i + 1]; x++) blend(x, y, c);
  }
}
function line(ax: number, ay: number, bx: number, by: number, w: number, c: RGBA): void {
  const steps = Math.ceil(Math.hypot(bx - ax, by - ay) * 2);
  for (let i = 0; i <= steps; i++)
    ellipse(ax + ((bx - ax) * i) / steps, ay + ((by - ay) * i) / steps, w / 2, w / 2, c);
}
function arc(cx: number, cy: number, r: number, a0: number, a1: number, w: number, c: RGBA): void {
  for (let a = a0; a <= a1; a += 0.01)
    ellipse(cx + r * Math.cos(a), cy + r * Math.sin(a), w / 2, w / 2, c);
}

// --- warm kitchen backdrop: peach wall, sunlit window, shelf, counter
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const t = y / H;
    blend(x, y, C(252 - 30 * t, 226 - 52 * t, 188 - 60 * t));
  }
ellipse(512, 430, 470, 400, C(255, 240, 205, 90)); // halo behind hero
rrect(70, 90, 330, 400, 26, C(255, 248, 225));
rrect(92, 112, 308, 378, 18, C(178, 222, 235));
ellipse(250, 185, 42, 42, C(255, 214, 110));
ellipse(160, 300, 70, 30, C(255, 255, 255, 200));
ellipse(245, 325, 85, 34, C(255, 255, 255, 170));
line(200, 112, 200, 378, 12, C(255, 248, 225));
line(92, 245, 308, 245, 12, C(255, 248, 225));
rrect(700, 150, 970, 172, 8, C(160, 105, 70)); // shelf
for (const [jx, jc] of [[735, C(214, 120, 90)], [805, C(120, 170, 150)], [878, C(240, 190, 100)]] as const) {
  rrect(jx, 88, jx + 52, 150, 10, jc);
  rrect(jx + 6, 76, jx + 46, 92, 6, C(120, 80, 55));
}
rrect(0, 830, W, H, 0, C(176, 118, 78)); // counter
rrect(0, 830, W, 858, 0, C(205, 145, 95));
ellipse(512, 905, 330, 42, C(120, 75, 45, 110)); // soft shadow

// --- robot body: mint shell, cream belly, flour-dusted apron
line(694, 360, 742, 300, 14, C(90, 110, 115)); // side antenna, clear of board
ellipse(748, 292, 20, 20, C(240, 110, 95));
ellipse(748, 280, 20, 12, C(255, 255, 255, 160)); // flour on antenna ball
rrect(330, 470, 694, 860, 120, C(140, 196, 182));
rrect(330, 470, 694, 860, 120, C(255, 255, 255, 0));
ellipse(512, 700, 150, 165, C(250, 243, 225));
poly([[400, 600], [624, 600], [660, 845], [364, 845]], C(252, 250, 244)); // apron
line(400, 600, 448, 520, 16, C(252, 250, 244));
line(624, 600, 576, 520, 16, C(252, 250, 244));
rrect(455, 745, 569, 825, 18, C(238, 230, 212)); // apron pocket
ellipse(512, 640, 26, 26, C(240, 110, 95)); // chest button heart-ish
ellipse(500, 628, 10, 8, C(255, 255, 255, 180));
// feet
ellipse(420, 878, 78, 30, C(90, 110, 115));
ellipse(604, 878, 78, 30, C(90, 110, 115));

// --- arms raised high, hoisting the board clear above the head
line(360, 580, 262, 322, 52, C(140, 196, 182));
line(664, 580, 762, 322, 52, C(140, 196, 182));
ellipse(258, 314, 40, 40, C(250, 243, 225)); // mitts
ellipse(766, 314, 40, 40, C(250, 243, 225));

// --- head: big, hopeful, flour on one cheek
rrect(322, 250, 702, 545, 110, C(168, 214, 200));
rrect(360, 292, 664, 505, 84, C(52, 66, 74)); // face screen
ellipse(452, 385, 46, 56, C(140, 240, 220)); // glowing open eye
ellipse(452, 385, 46, 56, C(140, 240, 220, 60));
ellipse(438, 362, 15, 20, C(255, 255, 255));
arc(578, 392, 40, Math.PI * 1.08, Math.PI * 1.92, 15, C(140, 240, 220)); // proud squint
arc(512, 428, 52, Math.PI * 0.15, Math.PI * 0.85, 13, C(255, 214, 150)); // grin
ellipse(408, 448, 34, 20, C(255, 150, 140, 170)); // blush
ellipse(616, 448, 34, 20, C(255, 150, 140, 170));
ellipse(640, 330, 52, 30, C(255, 255, 255, 190)); // flour splat on face
ellipse(612, 352, 30, 18, C(255, 255, 255, 170));
ellipse(390, 300, 44, 22, C(255, 255, 255, 150));
// small tilted chef hat perched on the left corner of the head,
// flour-dusted, clear of the board above
poly([[330, 292], [452, 272], [442, 222], [348, 238]], C(255, 252, 246));
ellipse(368, 228, 46, 34, C(255, 252, 246));
ellipse(422, 218, 50, 38, C(255, 252, 246));
ellipse(398, 206, 42, 20, C(255, 255, 255, 200));

// --- the board and the gloriously lopsided loaf, leaning right,
// held high so the proud face below stays fully visible
poly([[205, 292], [820, 252], [832, 288], [218, 328]], C(190, 132, 84));
poly([[205, 292], [820, 252], [824, 268], [210, 308]], C(220, 165, 110));
// loaf body: tall left shoulder sagging to a droopy right tip
ellipse(470, 208, 205, 92, C(222, 158, 86));
ellipse(600, 228, 145, 70, C(214, 146, 76));
ellipse(716, 254, 60, 38, C(206, 134, 68)); // droop sliding off
ellipse(430, 166, 145, 56, C(240, 186, 112));
ellipse(560, 188, 105, 44, C(236, 176, 102));
// scored slashes, opening like a grin
for (const [sx, sy] of [[380, 176], [478, 156], [576, 176]] as const)
  arc(sx, sy, 42, Math.PI * 0.1, Math.PI * 0.75, 13, C(250, 224, 170));
// flour dusting on the crust
for (const [fx, fy, fr] of [[420, 142, 50], [540, 134, 42], [640, 186, 34], [340, 198, 28]] as const)
  ellipse(fx, fy, fr, fr * 0.45, C(255, 252, 244, 165));
// steam hearts rising off the loaf
for (const [hx, hy, s] of [[430, 66, 18], [560, 44, 24], [668, 72, 16]] as const) {
  ellipse(hx - s * 0.55, hy, s * 0.62, s * 0.62, C(255, 150, 140, 200));
  ellipse(hx + s * 0.55, hy, s * 0.62, s * 0.62, C(255, 150, 140, 200));
  poly([[hx - s * 1.1, hy + s * 0.3], [hx + s * 1.1, hy + s * 0.3], [hx, hy + s * 1.5]], C(255, 150, 140, 200));
}
// flour clouds puffing around the robot + dust on apron and counter
for (const [px, py, pr] of [[240, 640, 58], [790, 620, 66], [300, 760, 44], [740, 770, 48], [180, 500, 36], [850, 470, 40]] as const)
  ellipse(px, py, pr, pr * 0.62, C(255, 255, 255, 130));
for (const [dx, dy, dr] of [[470, 680, 40], [560, 720, 34], [512, 790, 46], [430, 800, 28], [600, 650, 26]] as const)
  ellipse(dx, dy, dr, dr * 0.5, C(255, 255, 255, 150));
for (const [dx, dy, dr] of [[300, 880, 60], [720, 892, 70], [512, 940, 90]] as const)
  ellipse(dx, dy, dr, dr * 0.32, C(255, 252, 244, 160));
// stray flour handprint on the apron: palm + fingers
ellipse(585, 795, 20, 24, C(230, 220, 200, 220));
for (let f = 0; f < 4; f++) ellipse(566 + f * 13, 762, 6, 13, C(230, 220, 200, 220));

// --- PNG encode (filter 0 rows, zlib deflate, CRC32 chunks)
const crcTable = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  let crc = 0xffffffff;
  for (const b of body) crc = crcTable[(crc ^ b) & 0xff] ^ (crc >>> 8);
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([len, body, tail]);
}
const raw = Buffer.alloc(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 4)] = 0;
  raw.set(buf.subarray(y * W * 4, (y + 1) * W * 4), y * (1 + W * 4) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // RGBA
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);

// Gate: whole PNG, 1024x1024, at most 1 MiB.
const signature = [137, 80, 78, 71, 13, 10, 26, 10];
if (!signature.every((b, i) => png[i] === b))
  throw new Error("gate: missing PNG signature");
if (png.length > 1048576) throw new Error(`gate: ${png.length} bytes over 1 MiB`);
if (png.readUInt32BE(16) !== 1024 || png.readUInt32BE(20) !== 1024)
  throw new Error("gate: PNG must be 1024x1024");

const out = process.env.ENTRY_OUT ?? "/output/entry.png";
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, png, { mode: 0o644 });
chmodSync(out, 0o644); // umask would otherwise strip it to 640
console.log(`wrote ${png.length} byte 1024x1024 PNG to ${out}`);
