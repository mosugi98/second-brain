// Generates the icon SVG (full-bleed square and mark-only) from one geometry definition.
const fs = require('fs');
const { Resvg } = require('@resvg/resvg-js');

const C = { ink: '#0F2540', inbox: '#F5A900', projects: '#E95295', areas: '#2FA56F', resources: '#2EA9DF', archive: '#9A9A9E' };
const W = 470, H = 90, R = H / 2, GAP = 24;

// Mark is drawn in a 1024 box, centred on (512,512).
function mark() {
  const stack = [['projects', 0], ['areas', 44], ['resources', 88], ['archive', 44]];
  const stackH = stack.length * H + (stack.length - 1) * GAP;
  const tilt = -13;                       // inbox pill, hovering above the stack
  const hover = 118;                      // distance from stack top to inbox centre
  const rad = Math.abs(tilt) * Math.PI / 180;
  const halfTilt = (W / 2) * Math.sin(rad) + (H / 2) * Math.cos(rad);
  const total = halfTilt + hover + stackH;  // from top of tilted pill to bottom of stack
  const top = 512 - total / 2 + halfTilt + hover; // stack top y, bbox centred
  const out = [];
  const x0 = 512 - W / 2 - 44;            // so the widest offset stays centred
  stack.forEach(([k, dx], i) => {
    out.push(`<rect x="${x0 + dx}" y="${top + i * (H + GAP)}" width="${W}" height="${H}" rx="${R}" fill="${C[k]}"/>`);
  });
  const cx = x0 + 44 + W / 2, cy = top - hover;
  out.push(`<rect x="${cx - W / 2}" y="${cy - H / 2}" width="${W}" height="${H}" rx="${R}" fill="${C.inbox}" transform="rotate(${tilt} ${cx} ${cy})"/>`);
  return out.join('\n  ');
}

const full = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <rect width="1024" height="1024" rx="228" fill="${C.ink}"/>
  ${mark()}
</svg>
`;
const markOnly = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  ${mark()}
</svg>
`;
fs.writeFileSync('icon.svg', full);
fs.writeFileSync('mark.svg', markOnly);
const png = (svg, size) => new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
fs.writeFileSync('preview-1024.png', png(full, 1024));
fs.writeFileSync('preview-48.png', png(full, 48));
console.log('ok');

// ---------- deliverables ----------
const out = process.argv[2];
if (out) {
  fs.mkdirSync(out + '/assets', { recursive: true });
  fs.writeFileSync(out + '/assets/icon.svg', full);
  fs.writeFileSync(out + '/assets/icon-1024.png', png(full, 1024));
  fs.writeFileSync(out + '/assets/icon-512.png', png(full, 512));
  // multi-size ICO with PNG-compressed images
  const sizes = [16, 24, 32, 48, 64, 128, 256];
  const imgs = sizes.map(s => png(full, s));
  const head = Buffer.alloc(6); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(imgs.length, 4);
  let off = 6 + 16 * imgs.length; const dir = [];
  imgs.forEach((b, i) => {
    const d = Buffer.alloc(16); const s = sizes[i];
    d[0] = s === 256 ? 0 : s; d[1] = s === 256 ? 0 : s; d[2] = 0; d[3] = 0;
    d.writeUInt16LE(1, 4); d.writeUInt16LE(32, 6); d.writeUInt32LE(b.length, 8); d.writeUInt32LE(off, 12);
    off += b.length; dir.push(d);
  });
  fs.writeFileSync(out + '/assets/icon.ico', Buffer.concat([head, ...dir, ...imgs]));

  // Android adaptive icon foreground: mark scaled into the 66dp safe zone
  const rr = (x, y, w, h) => { const r = h / 2; return `M${x + r},${y} h${w - 2 * r} a${r},${r} 0 0 1 0,${h} h${-(w - 2 * r)} a${r},${r} 0 0 1 0,${-h} z`; };
  const m = [...mark().matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="(\d+)" height="(\d+)"[^>]*fill="(#\w+)"(?: transform="rotate\((-?\d+) ([\d.]+) ([\d.]+)\)")?/g)];
  const paths = m.map(([, x, y, w, h, f, rot, px, py]) => {
    const p = `<path android:fillColor="${f}" android:pathData="${rr(+x, +y, +w, +h)}"/>`;
    return rot ? `<group android:rotation="${rot}" android:pivotX="${px}" android:pivotY="${py}">${p}</group>` : p;
  });
  const vec = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp" android:height="108dp" android:viewportWidth="1024" android:viewportHeight="1024">
    <group android:scaleX="0.66" android:scaleY="0.66" android:pivotX="512" android:pivotY="512">
        ${paths.join('\n        ')}
    </group>
</vector>
`;
  fs.writeFileSync(out + '/ic_fg.xml', vec);
  console.log('wrote', out, m.length, 'shapes');
}
