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

  // Clean warm Hong Kong terrazzo concrete base
  ctx.fillStyle = '#C9BCA8';
  ctx.fillRect(0, 0, 1024, 1024);

  // Fine gentle terrazzo speckles
  const speckColors = ['#B2A38D', '#D8CCB8', '#9C8E7A', '#E8DFCF', '#AFA28E'];
  for (let i = 0; i < 2800; i += 1) {
    ctx.fillStyle = speckColors[i % speckColors.length];
    ctx.globalAlpha = 0.28;
    ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2 + Math.random() * 2, 2 + Math.random() * 2);
  }
  ctx.globalAlpha = 1;

  // Clean tile joints
  ctx.strokeStyle = 'rgba(92, 76, 58, 0.14)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 1020, 1020);
  ctx.beginPath();
  ctx.moveTo(512, 0);
  ctx.lineTo(512, 1024);
  ctx.moveTo(0, 512);
  ctx.lineTo(1024, 512);
  ctx.stroke();

  // Crisp ochre yellow parking bay outline (centered slightly forward for car bay)
  ctx.strokeStyle = 'rgba(217, 155, 38, 0.8)';
  ctx.lineWidth = 12;
  ctx.strokeRect(290, 290, 444, 520);

  return finalizeTexture(c);
}

export function createTileWallTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  // Upper warm cream plaster
  ctx.fillStyle = '#F4EBDA';
  ctx.fillRect(0, 0, 512, 260);
  for (let i = 0; i < 36; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(212, 192, 158, 0.1)' : 'rgba(255, 252, 245, 0.18)';
    ctx.beginPath();
    ctx.arc(Math.random() * 512, Math.random() * 260, 22 + Math.random() * 44, 0, Math.PI * 2);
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
      const shade = ((x / tileW + y / tileH) % 2 === 0) ? '#97C6B4' : '#89B8A6';
      ctx.fillStyle = shade;
      ctx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(x + 4, y + 4, tileW - 8, 6);
    }
  }

  return finalizeTexture(c, { repeatX: 3, repeatY: 1 });
}

export function createGarageSignTexture(title, subtitle) {
  const c = makeCanvas(640, 180);
  const ctx = c.getContext('2d');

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
  ctx.fillStyle = '#F5F3EE';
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

export function createWoodTexture(hex = '#8B5E3C') {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 36; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(56, 32, 16, 0.12)' : 'rgba(232, 194, 148, 0.1)';
    ctx.fillRect(0, Math.random() * 256, 256, 2 + Math.random() * 5);
  }
  return finalizeTexture(c);
}

export function createSrsTexture() {
  const c = makeCanvas(256, 192);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#252322';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#52525B';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 236, 172);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '900 72px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SRS', 128, 76);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(36, 122, 184, 34);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 22px ui-monospace, Menlo, monospace';
  ctx.fillText('AIRBAG', 128, 139);
  return finalizeTexture(c);
}

export function createBrakeWarningTexture() {
  const c = makeCanvas(256, 192);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#B91C1C';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 176);

  // Warning triangle
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 24);
  ctx.lineTo(170, 96);
  ctx.lineTo(86, 96);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#111827';
  ctx.font = '900 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 128, 72);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 52px ui-monospace, Menlo, monospace';
  ctx.fillText('BRAKE', 128, 146);
  return finalizeTexture(c);
}

export function createSteeringMarkTexture() {
  const c = makeCanvas(256, 96);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(0, 0, 256, 20);
  ctx.fillRect(0, 76, 256, 20);
  ctx.fillStyle = '#111827';
  ctx.font = '900 42px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('STEER', 128, 49);
  return finalizeTexture(c);
}

export function createPressButtonTexture() {
  const c = makeCanvas(192, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(0, 0, 192, 128);
  ctx.strokeStyle = '#FEE2E2';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 176, 112);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 40px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PRESS', 96, 65);
  return finalizeTexture(c);
}

export function createFakeBadgeTexture(customDataUrl = null) {
  const c = makeCanvas(256, 160);
  const ctx = c.getContext('2d');

  // Silver foil sticker backing + hand-drawn goofy marker smiley
  ctx.fillStyle = '#FEF9C3';
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = '#1C1917';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 240, 144);

  // Inner scribbled circle
  ctx.strokeStyle = '#2563EB';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(128, 78, 54, 48, -0.06, 0, Math.PI * 2);
  ctx.stroke();

  // Goofy ^ ▽ ^ face
  ctx.strokeStyle = '#1C1917';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(96, 68);
  ctx.lineTo(106, 56);
  ctx.lineTo(116, 68);
  ctx.moveTo(140, 68);
  ctx.lineTo(150, 56);
  ctx.lineTo(160, 68);
  ctx.stroke();

  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.moveTo(110, 86);
  ctx.lineTo(146, 86);
  ctx.lineTo(128, 108);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1C1917';
  ctx.font = '900 22px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PRO☆DIY', 128, 134);

  const tex = finalizeTexture(c);
  if (customDataUrl && typeof Image !== 'undefined') {
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, 256, 160);
      ctx.strokeStyle = '#CA8A04';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 240, 144);
      ctx.drawImage(img, 58, 14, 140, 132);
      tex.needsUpdate = true;
    };
    img.src = customDataUrl;
  }
  return tex;
}

// ===== Stage 3 Procedural Textures =====

export function createRwbBagTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 256, 256);
  // Two-axis woven HK red-white-blue plaid (classic nylon bag look)
  const bands = [
    { pos: 0, size: 42, color: '#DC2626' },
    { pos: 42, size: 18, color: '#FFFFFF' },
    { pos: 60, size: 8, color: '#2563EB' },
    { pos: 68, size: 18, color: '#FFFFFF' },
    { pos: 86, size: 42, color: '#1D4ED8' },
    { pos: 128, size: 42, color: '#DC2626' },
    { pos: 170, size: 18, color: '#FFFFFF' },
    { pos: 188, size: 8, color: '#1D4ED8' },
    { pos: 196, size: 18, color: '#FFFFFF' },
    { pos: 214, size: 42, color: '#2563EB' },
  ];
  for (const b of bands) {
    ctx.fillStyle = b.color;
    ctx.fillRect(b.pos, 0, b.size, 256);
  }
  ctx.globalAlpha = 0.42;
  for (const b of bands) {
    ctx.fillStyle = b.color;
    ctx.fillRect(0, b.pos, 256, b.size);
  }
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = '#0F172A';
  for (let i = 0; i < 256; i += 8) {
    ctx.fillRect(i, 0, 2, 256);
    ctx.fillRect(0, i, 256, 2);
  }
  ctx.globalAlpha = 1;
  return finalizeTexture(c, { repeatX: 0.9, repeatY: 0.9 });
}

export function createCarbonWeaveTexture() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#18181B';
  ctx.fillRect(0, 0, 128, 128);
  const sz = 16;
  for (let y = 0; y < 128; y += sz) {
    for (let x = 0; x < 128; x += sz) {
      const bright = ((x / sz + y / sz) % 2) === 0;
      ctx.fillStyle = bright ? '#3F3F46' : '#222226';
      ctx.fillRect(x, y, sz, sz);
      ctx.fillStyle = bright ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.22)';
      ctx.fillRect(x, y, sz, 4);
    }
  }
  return finalizeTexture(c, { repeatX: 3, repeatY: 3 });
}

export function createCardboardTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#C69C6D';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(115, 74, 38, 0.14)' : 'rgba(255, 232, 198, 0.12)';
    ctx.fillRect(0, y, 256, 3);
  }
  // Packing tape strip & DIY marker arrow
  ctx.fillStyle = 'rgba(245, 222, 179, 0.55)';
  ctx.fillRect(0, 108, 256, 36);
  ctx.fillStyle = '#5B3A1E';
  ctx.font = '900 30px "PingFang HK", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('易碎品 ↑', 128, 72);
  ctx.font = '800 22px monospace';
  ctx.fillText('DIY GT-R', 128, 198);
  return finalizeTexture(c);
}

export function createDriftStitchTexture() {
  const c = makeCanvas(256, 96);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9CA3AF';
  ctx.fillRect(0, 0, 256, 96);
  // Duct tape grain
  for (let i = 0; i < 60; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(30,41,59,0.08)';
    ctx.fillRect(0, Math.random() * 96, 256, 2);
  }
  // Crack seam
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 48);
  ctx.lineTo(256, 48);
  ctx.stroke();
  // Cross zip ties (X X X)
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 7;
  for (let x = 28; x < 240; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x - 14, 22);
    ctx.lineTo(x + 14, 74);
    ctx.moveTo(x + 14, 22);
    ctx.lineTo(x - 14, 74);
    ctx.stroke();
  }
  return finalizeTexture(c);
}

export function createDecalTexture(decalId) {
  const c = makeCanvas(512, 160);
  const ctx = c.getContext('2d');
  if (decalId === 'p_plate') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, 492, 140);
    ctx.fillStyle = '#DC2626';
    ctx.font = '900 112px ui-sans-serif, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('P', 256, 86);
  } else if (decalId === 'tofu_decal') {
    ctx.fillStyle = '#F5F3EE';
    ctx.fillRect(0, 0, 512, 160);
    ctx.fillStyle = '#18181B';
    ctx.font = '900 58px "PingFang HK", "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('藤原豆腐店', 256, 66);
    ctx.font = '800 32px "PingFang HK", "Noto Sans TC", sans-serif';
    ctx.fillText('（自家用）', 256, 122);
  } else if (decalId === 'akina_god') {
    ctx.fillStyle = '#18181B';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 144);
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 66px "PingFang HK", "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('秋名山車神', 256, 82);
  } else if (decalId === 'angry_cat') {
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = '#EA580C';
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 492, 140);
    ctx.fillStyle = '#9A3412';
    ctx.font = '900 58px "PingFang HK", "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('內有惡貓 😼', 256, 82);
  } else {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 512, 160);
  }
  return finalizeTexture(c);
}

export function createGoldPlateTexture(plateText) {
  const c = makeCanvas(256, 68);
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 256, 68);
  grad.addColorStop(0, '#CA8A04');
  grad.addColorStop(0.45, '#FEF08A');
  grad.addColorStop(0.65, '#FACC15');
  grad.addColorStop(1, '#A16207');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 68);
  ctx.strokeStyle = '#422006';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 62);
  ctx.fillStyle = '#1C1917';
  ctx.font = '900 38px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((plateText || 'HK 888').toUpperCase(), 128, 36);
  return finalizeTexture(c);
}

export function createLogoCanvasTexture(customLogo) {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 236, 236);
  ctx.fillStyle = '#FACC15';
  ctx.font = '900 54px "PingFang HK", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((customLogo && customLogo.brandName ? customLogo.brandName.slice(0, 2) : '黑心'), 128, 128);

  const tex = finalizeTexture(c);
  if (customLogo && customLogo.dataUrl && typeof Image !== 'undefined') {
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, 256, 256);
      ctx.drawImage(img, 0, 0, 256, 256);
      tex.needsUpdate = true;
    };
    img.src = customLogo.dataUrl;
  }
  return tex;
}

