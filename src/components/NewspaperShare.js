// Shareable 《香港車壇日報》 Extra Tabloid Exporter (zero extra WebGL context — draws straight from live 2D #crash-3d-canvas)
import { showToast } from '../state.js';

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function wrapCjkLines(ctx, text, maxWidth, maxLines = 4) {
  const chars = Array.from(String(text || ''));
  const lines = [];
  let line = '';
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (ch === '\n') {
      lines.push(line);
      line = '';
      if (lines.length >= maxLines) break;
      continue;
    }
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      lines.push(line);
      line = ch;
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (lines.length < maxLines && line) {
    lines.push(line);
  } else if (lines.length === maxLines && line) {
    lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, -1)}…`;
  }
  return lines;
}

export function buildNewspaperShareCanvas(crashCanvas, shift, state) {
  const W = 720;
  const H = 1040;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const modal = (shift && shift.modal) || {};
  const car = (shift && shift.car) || { name: '無名客車' };
  const brandName = (state && state.save && state.save.customLogo && state.save.customLogo.brandName) || '黑心車廠';

  // Warm newsprint background & subtle halftone paper lines
  ctx.fillStyle = '#F4EFE1';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(26, 20, 16, 0.035)';
  for (let y = 0; y < H; y += 16) {
    ctx.fillRect(0, y, W, 1);
  }

  // Outer tabloid border
  ctx.strokeStyle = '#1A1410';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, W - 36, H - 36);

  // Red & Blue siren strip at top
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(23, 23, (W - 46) * 0.5, 18);
  ctx.fillStyle = '#1D4ED8';
  ctx.fillRect(23 + (W - 46) * 0.5, 23, (W - 46) * 0.5, 18);

  // Masthead
  ctx.strokeStyle = '#1A1410';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(48, 60);
  ctx.lineTo(W - 48, 60);
  ctx.stroke();

  ctx.fillStyle = '#1A1410';
  ctx.font = '900 48px "PingFang HK", "Noto Sans TC", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('香港車壇日報', 50, 114);

  const now = new Date();
  const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
  ctx.fillStyle = '#B91C1C';
  ctx.font = '900 22px ui-monospace, "PingFang HK", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('號外 EXTRA', W - 50, 96);
  ctx.fillStyle = '#57534E';
  ctx.font = '700 17px ui-monospace, sans-serif';
  ctx.fillText(dateStr, W - 50, 120);
  ctx.textAlign = 'left';

  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(48, 134);
  ctx.lineTo(W - 48, 134);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 142);
  ctx.lineTo(W - 48, 142);
  ctx.stroke();

  // Breaking news pill
  ctx.fillStyle = '#DC2626';
  drawRoundRect(ctx, 50, 158, 126, 36, 6);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 21px "PingFang HK", "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('突發新聞', 113, 184);
  ctx.textAlign = 'left';

  // Wrapped bold headline
  ctx.fillStyle = '#1A1410';
  ctx.font = '900 34px "PingFang HK", "Noto Sans TC", sans-serif';
  const headlineLines = wrapCjkLines(ctx, modal.headline || '【突發】黑心車房出大事！', W - 104, 2);
  let curY = 236;
  for (const ln of headlineLines) {
    ctx.fillText(ln, 50, curY);
    curY += 44;
  }

  // Exact-aspect 616 x 330 framed 3D color crash photo
  const px = 52;
  const py = Math.max(296, curY + 6);
  const pw = 616;
  const ph = 330;

  ctx.fillStyle = '#1C1917';
  drawRoundRect(ctx, px, py, pw, ph, 10);
  ctx.fill();

  ctx.save();
  drawRoundRect(ctx, px, py, pw, ph, 10);
  ctx.clip();
  if (crashCanvas && crashCanvas.width > 0 && crashCanvas.height > 0) {
    // Aspect-cover crop from crashCanvas into 616 x 330 without stretching
    const srcAspect = crashCanvas.width / crashCanvas.height;
    const dstAspect = pw / ph;
    let sx = 0;
    let sy = 0;
    let sw = crashCanvas.width;
    let sh = crashCanvas.height;
    if (srcAspect > dstAspect) {
      sw = crashCanvas.height * dstAspect;
      sx = (crashCanvas.width - sw) * 0.5;
    } else {
      sh = crashCanvas.width / dstAspect;
      sy = (crashCanvas.height - sh) * 0.5;
    }
    ctx.drawImage(crashCanvas, sx, sy, sw, sh, px, py, pw, ph);
  }
  ctx.restore();

  ctx.strokeStyle = '#1A1410';
  ctx.lineWidth = 4;
  drawRoundRect(ctx, px, py, pw, ph, 10);
  ctx.stroke();

  // Caption bar
  ctx.fillStyle = '#44403C';
  ctx.font = '800 18px "PingFang HK", "Noto Sans TC", sans-serif';
  ctx.fillText(`▲ 現場彩色 3D 閉路電視直擊 · 出事車款：${car.name}`, px + 2, py + ph + 28);

  // Lead paragraph
  const leadY = py + ph + 66;
  ctx.fillStyle = '#1A1410';
  ctx.font = '700 22px "PingFang HK", "Noto Sans TC", sans-serif';
  const leadText = `出事原因：${modal.reasonText || '亂拆重要安全件'}。${modal.body || '警方已圍封現場調查。'}`;
  const leadLines = wrapCjkLines(ctx, leadText, W - 104, 3);
  leadLines.forEach((ln, idx) => {
    ctx.fillText(ln, 50, leadY + idx * 32);
  });

  // Red penalty summary box
  const boxY = Math.min(826, leadY + leadLines.length * 32 + 16);
  ctx.fillStyle = '#FEF2F2';
  drawRoundRect(ctx, 50, boxY, W - 100, 126, 12);
  ctx.fill();
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  const rows = [
    ['事故罰款（已扣現金）', `-$${(modal.finePaid || 0).toLocaleString()} / $${(modal.fineAmount || 180).toLocaleString()}`],
    ['累計出事轉工 / 扣底薪', `${modal.jobChanges || 1} 次（底薪 -$${modal.wagePenalty || 2}）`],
    ['個人聲望損失', `-${modal.personalRepLoss || 20}（現時 ${modal.personalRep ?? 0}）`],
  ];
  rows.forEach(([k, v], i) => {
    const ry = boxY + 34 + i * 32;
    ctx.fillStyle = '#7F1D1D';
    ctx.font = '800 20px "PingFang HK", "Noto Sans TC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(k, 72, ry);
    ctx.fillStyle = '#DC2626';
    ctx.font = '900 21px ui-monospace, "PingFang HK", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(v, W - 72, ry);
  });
  ctx.textAlign = 'left';

  // Footer with involved mechanic brand + game URL
  ctx.fillStyle = '#1A1410';
  ctx.fillRect(23, H - 72, W - 46, 49);
  ctx.fillStyle = '#FACC15';
  ctx.font = '900 18px "PingFang HK", "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    `涉事師傅：${brandName} ｜ 《有職業道德嘅黑心車房》areyoureallyfixingcarorwhat.vercel.app`,
    W * 0.5,
    H - 40,
    W - 70,
  );
  ctx.textAlign = 'left';

  return c;
}

export async function shareOrDownloadNewspaper(cardCanvas, headline = '香港車壇日報') {
  const dataUrl = cardCanvas.toDataURL('image/png');
  try {
    if (navigator.canShare && cardCanvas.toBlob) {
      const blob = await new Promise((res) => cardCanvas.toBlob(res, 'image/png'));
      if (blob) {
        const file = new File([blob], 'hk-car-news-extra.png', { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `香港車壇日報號外：${headline}`,
            text: `【突發】${headline} — 有職業道德嘅黑心車房`,
            files: [file],
          });
          return true;
        }
      }
    }
  } catch {
    // User cancelled share or browser rejected share API; fall back to download
  }
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `hk-car-news-${Date.now()}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  showToast('已匯出《香港車壇日報》號外圖片！');
  return true;
}
