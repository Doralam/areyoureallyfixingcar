import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createFloorTexture() {
  const c = makeCanvas(1024, 1024);
  const ctx = c.getContext('2d');

  // Warm Hong Kong terrazzo concrete base
  ctx.fillStyle = '#B8AB98';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle concrete blotches
  for (let i = 0; i < 140; i += 1) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const r = 24 + Math.random() * 88;
    const tone = i % 2 === 0 ? 'rgba(138, 124, 104, 0.16)' : 'rgba(220, 209, 189, 0.14)';
    ctx.fillStyle = tone;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine terrazzo aggregate speckles
  const speckColors = ['#7D7265', '#9C8F7D', '#D9CEBC', '#6B5E50', '#ECE3D2'];
  for (let i = 0; i < 3600; i += 1) {
    ctx.fillStyle = speckColors[i % speckColors.length];
    ctx.globalAlpha = 0.25 + Math.random() * 0.25;
    ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2 + Math.random() * 2.5, 2 + Math.random() * 2.5);
  }
  ctx.globalAlpha = 1;

  // Expansion joint grid (subtle concrete slabs, not sci-fi!)
  ctx.strokeStyle = 'rgba(72, 60, 48, 0.18)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 1020, 1020);
  ctx.beginPath();
  ctx.moveTo(512, 0);
  ctx.lineTo(512, 1024);
  ctx.moveTo(0, 512);
  ctx.lineTo(1024, 512);
  ctx.stroke();

  // Soft warm oil drip stain under the parking bay
  const oil = ctx.createRadialGradient(510, 520, 14, 510, 520, 145);
  oil.addColorStop(0, 'rgba(62, 46, 32, 0.36)');
  oil.addColorStop(0.5, 'rgba(84, 62, 42, 0.16)');
  oil.addColorStop(1, 'rgba(84, 62, 42, 0)');
  ctx.fillStyle = oil;
  ctx.beginPath();
  ctx.ellipse(510, 520, 145, 110, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // Painted yellow ochre parking bay box
  ctx.strokeStyle = 'rgba(217, 155, 38, 0.72)';
  ctx.lineWidth = 14;
  ctx.strokeRect(265, 210, 494, 604);

  return finalizeTexture(c);
}

export function createTileWallTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  // Upper warm cream plaster
  ctx.fillStyle = '#EFE3CC';
  ctx.fillRect(0, 0, 512, 260);
  for (let i = 0; i < 65; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(196, 174, 138, 0.14)' : 'rgba(255, 250, 240, 0.22)';
    ctx.beginPath();
    ctx.arc(Math.random() * 512, Math.random() * 260, 16 + Math.random() * 44, 0, Math.PI * 2);
    ctx.fill();
  }

  // Retro HK jade-green border molding stripe
  ctx.fillStyle = '#3B6F5F';
  ctx.fillRect(0, 252, 512, 16);
  ctx.fillStyle = '#D99B26';
  ctx.fillRect(0, 268, 512, 6);

  // Lower classic mint-jade ceramic tiles
  ctx.fillStyle = '#8DBBA9';
  ctx.fillRect(0, 274, 512, 238);
  const tileW = 64;
  const tileH = 48;
  for (let y = 274; y < 512; y += tileH) {
    for (let x = 0; x < 512; x += tileW) {
      const shade = ((x / tileW + y / tileH) % 2 === 0) ? '#94C2B0' : '#85B3A1';
      ctx.fillStyle = shade;
      ctx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
      // Slight ceramic specular highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(x + 4, y + 4, tileW - 8, 6);
    }
  }

  // Subtle grime at floor edge
  const grime = ctx.createLinearGradient(0, 440, 0, 512);
  grime.addColorStop(0, 'rgba(62, 48, 34, 0)');
  grime.addColorStop(1, 'rgba(62, 48, 34, 0.34)');
  ctx.fillStyle = grime;
  ctx.fillRect(0, 440, 512, 72);

  return finalizeTexture(c, { repeatX: 2, repeatY: 1 });
}

export function createRustPaintTexture(baseHex, rustHex = '#8C4422') {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Weathered matte variation
  for (let i = 0; i < 90; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,244,225,0.08)' : 'rgba(40,28,18,0.1)';
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 8 + Math.random() * 26, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm rust & primer patches
  for (let i = 0; i < 24; i += 1) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 6 + Math.random() * 22;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, rustHex);
    grad.addColorStop(0.65, 'rgba(138, 68, 34, 0.55)');
    grad.addColorStop(1, 'rgba(138, 68, 34, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine scuff scratches
  ctx.strokeStyle = 'rgba(245, 232, 208, 0.25)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 12; i += 1) {
    const x = Math.random() * 220;
    const y = Math.random() * 240;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 14 + Math.random() * 24, y + (Math.random() - 0.5) * 8);
    ctx.stroke();
  }

  return finalizeTexture(c);
}

export function createGarageSignTexture(title, subtitle) {
  const c = makeCanvas(640, 180);
  const ctx = c.getContext('2d');

  // Cream enamel background with red HK shop frame
  ctx.fillStyle = '#FFF6E3';
  ctx.fillRect(0, 0, 640, 180);
  ctx.strokeStyle = '#C8372D';
  ctx.lineWidth = 16;
  ctx.strokeRect(10, 10, 620, 160);
  ctx.strokeStyle = '#332219';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 592, 132);

  ctx.fillStyle = '#C8372D';
  ctx.font = '900 72px "PingFang HK", "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 320, 78);

  ctx.fillStyle = '#2F6857';
  ctx.font = '800 28px "PingFang HK", "Noto Sans TC", sans-serif';
  ctx.fillText(subtitle, 320, 133);

  return finalizeTexture(c);
}

export function createPosterTexture(lines, bgHex = '#FEF3C7', borderHex = '#332219', fgHex = '#332219') {
  const c = makeCanvas(256, 320);
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 12;
  ctx.strokeRect(8, 8, 240, 304);

  ctx.fillStyle = fgHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const startY = 160 - ((lines.length - 1) * 54) / 2;
  lines.forEach((line, i) => {
    ctx.font = line.big
      ? '900 42px "PingFang HK", "Noto Sans TC", sans-serif'
      : '800 28px "PingFang HK", "Noto Sans TC", sans-serif';
    ctx.fillStyle = line.color || fgHex;
    ctx.fillText(line.text, 128, startY + i * 54);
  });

  return finalizeTexture(c);
}

export function createCalendarTexture() {
  const c = makeCanvas(256, 360);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFDF5';
  ctx.fillRect(0, 0, 256, 360);
  ctx.fillStyle = '#C8372D';
  ctx.fillRect(0, 0, 256, 76);
  ctx.fillStyle = '#FFF8EC';
  ctx.font = '900 34px "PingFang HK", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('通勝日曆', 128, 48);

  ctx.fillStyle = '#C8372D';
  ctx.font = '900 108px "PingFang HK", sans-serif';
  ctx.fillText('廿六', 128, 174);

  ctx.strokeStyle = '#C8372D';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(22, 232);
  ctx.lineTo(234, 232);
  ctx.stroke();

  ctx.fillStyle = '#2F6857';
  ctx.font = '900 28px "PingFang HK", sans-serif';
  ctx.fillText('宜：拆冷氣', 128, 274);

  ctx.fillStyle = '#DC2626';
  ctx.fillText('忌：拆迫力', 128, 322);

  return finalizeTexture(c);
}

export function createPlateTexture(plateText, isRear = false) {
  const c = makeCanvas(256, 68);
  const ctx = c.getContext('2d');
  ctx.fillStyle = isRear ? '#F5C42A' : '#F8F6EE';
  ctx.fillRect(0, 0, 256, 68);
  ctx.strokeStyle = '#1E1A16';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 62);
  ctx.fillStyle = '#1A1612';
  ctx.font = '900 38px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(plateText || 'HK 888', 128, 36);
  return finalizeTexture(c);
}

export function createPandaDoorTexture() {
  const c = makeCanvas(512, 160);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#F6F1E6';
  ctx.fillRect(0, 0, 512, 160);
  ctx.fillStyle = '#1C1917';
  ctx.font = '900 54px "PingFang HK", "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('藤原豆腐店', 256, 66);
  ctx.font = '800 30px "PingFang HK", "Noto Sans TC", sans-serif';
  ctx.fillText('（自家用）', 256, 120);
  return finalizeTexture(c);
}

export function createShutterTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8F9699';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = '#A8AFB2';
    ctx.fillRect(0, y, 256, 6);
    ctx.fillStyle = '#5F6568';
    ctx.fillRect(0, y + 10, 256, 6);
  }
  return finalizeTexture(c, { repeatX: 2, repeatY: 1 });
}

export function createWoodTexture(hex = '#8B5E3C') {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 42; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(56, 32, 16, 0.14)' : 'rgba(232, 194, 148, 0.1)';
    ctx.fillRect(0, Math.random() * 256, 256, 2 + Math.random() * 6);
  }
  return finalizeTexture(c);
}
