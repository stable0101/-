// 生成工作台 PWA 图标（纯 Node，无第三方依赖）
// 输出：icon-192.png / icon-512.png / apple-touch-icon.png（太阳 + 中国风绿底）
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// ---- CRC32 ----
const crcTable = (() => {
  const t = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}
function lerp(a, b, t) { return Math.round(a + (b - a) * t); }
function colorAt(x, y, w, h) {
  const v = y / (h - 1);
  // 背景：上 #82a740(130,167,64) → 下 #1c8d6c(28,141,108)
  let r = lerp(130, 28, v), g = lerp(167, 141, v), b = lerp(64, 108, v);
  const cx = w / 2, cy = h * 0.46, R = w * 0.20;
  const dx = x - cx, dy = y - cy, dist = Math.hypot(dx, dy);
  const sun = [255, 209, 102];
  // 光芒（12 道，每 30°）
  if (dist >= R * 1.18 && dist <= R * 1.62) {
    const step = Math.PI / 6;
    const ang = Math.atan2(dy, dx);
    const nearest = Math.round(ang / step) * step;
    if (Math.abs(ang - nearest) < 0.10) { r = sun[0]; g = sun[1]; b = sun[2]; }
  }
  // 太阳本体
  if (dist <= R) { r = sun[0]; g = sun[1]; b = sun[2]; }
  // 白色描边
  const bw = Math.max(4, w * 0.012);
  if (x < bw || y < bw || x >= w - bw || y >= h - bw) { r = 248; g = 252; b = 246; }
  return [r, g, b];
}
function makePNG(size) {
  const w = size, h = size;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  let p = 0;
  for (let y = 0; y < h; y++) {
    raw[p++] = 0; // filter: none
    for (let x = 0; x < w; x++) {
      const [r, g, b] = colorAt(x, y, w, h);
      raw[p++] = r; raw[p++] = g; raw[p++] = b; raw[p++] = 255;
    }
  }
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const idat = zlib.deflateSync(raw);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}
const OUT = path.join(__dirname, 'public');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'icon-192.png'), makePNG(192));
fs.writeFileSync(path.join(OUT, 'icon-512.png'), makePNG(512));
fs.writeFileSync(path.join(OUT, 'apple-touch-icon.png'), makePNG(180));
console.log('icons generated: 192 / 512 / 180');
