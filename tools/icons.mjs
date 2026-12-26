// Custom minimalist geometric ledger & threshold mark for nz-gst-provisional (#f5f3ec on #275342 NZ fern green).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function inRoundedRect(x, y, rx, ry, rw, rh, r) {
  const cx = Math.max(rx + r, Math.min(rx + rw - r, x));
  const cy = Math.max(ry + r, Math.min(ry + rh - r, y));
  if (x >= rx + r && x <= rx + rw - r && y >= ry && y <= ry + rh) return true;
  if (y >= ry + r && y <= ry + rh - r && x >= rx && x <= rx + rw) return true;
  return Math.hypot(x - cx, y - cy) <= r;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const r = n * 0.032;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = x + 0.5;
      const v = y + 0.5;
      // Three ascending provisional instalment bars + gold GST threshold bar
      const bar1 = inRoundedRect(u, v, n * 0.20, n * 0.52, n * 0.14, n * 0.26, r);
      const bar2 = inRoundedRect(u, v, n * 0.43, n * 0.38, n * 0.14, n * 0.40, r);
      const bar3 = inRoundedRect(u, v, n * 0.66, n * 0.22, n * 0.14, n * 0.56, r);
      const thresholdLine = u >= n * 0.16 && u <= n * 0.84 && Math.abs(v - n * 0.45) < n * 0.018;
      const color = thresholdLine ? 0xd9a441 : (bar1 || bar2 || bar3) ? 0xf5f3ec : 0x275342;
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
