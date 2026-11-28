import fs from 'node:fs';
import zlib from 'node:zlib';

function crc32(buf) {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (~c) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
}
function png(size) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  const px = (x, y, r, g, b, a = 255) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const row = y * (size * 4 + 1) + 1 + x * 4;
    raw[row] = r; raw[row + 1] = g; raw[row + 2] = b; raw[row + 3] = a;
  };
  const cx = size / 2, cy = size / 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const d = Math.hypot(x - cx, y - cy) / (size * 0.53);
    if (d <= 1) {
      const g = Math.round(20 + d * 40);
      px(x, y, 11, 45 + g, 28 + Math.round(g * 0.6));
    } else {
      px(x, y, 248, 250, 252);
    }
  }
  const S = size / 64;
  const line = (x1, y1, x2, y2, width, color) => {
    const steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1) * S);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = (x1 + (x2 - x1) * t) * S;
      const y = (y1 + (y2 - y1) * t) * S;
      for (let dx = -width; dx <= width; dx++) for (let dy = -width; dy <= width; dy++) {
        if (dx * dx + dy * dy <= width * width) px(Math.round(x + dx), Math.round(y + dy), ...color);
      }
    }
  };
  // trunk
  line(32, 54, 32, 25, 2.4 * S / S, [161, 98, 7]);
  // fronds (simple radial leaves)
  const leaves = [[8, 20], [56, 20], [14, 8], [50, 8], [8, 38], [56, 38], [32, 4]];
  for (const [ex, ey] of leaves) {
    line(32, 25, ex, ey, 1.8 * S / S, [34, 197, 94]);
    line(32, 25, ex, ey, 1.0 * S / S, [74, 222, 128]);
  }
  // coconuts / center
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
    if (dx * dx + dy * dy <= 9) px(Math.round((32 + dx) * S), Math.round((25 + dy) * S), 234, 179, 8);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
for (const s of [192, 512]) {
  fs.writeFileSync(new URL(`../public/icon-${s}.png`, import.meta.url), png(s));
  console.log(`icon-${s}.png generated`);
}
