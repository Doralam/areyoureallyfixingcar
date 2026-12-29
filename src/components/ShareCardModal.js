// Stage 3 Share Card Modal — captures single-context 3D showcase snapshot & exports crisp 720x1040 HK card
import { getChassis } from '../data/chassis.js';
import { getPartDef } from '../data/parts.js';
import {
  NINE_MOD_CATEGORY_KEYS,
  getTotalModItemCount,
  calculateBuildValue,
  getPlayerTitle,
} from '../data/mods.js';
import { getState, getActiveChassisMods, getPersonalRepRank, closeOverlayModal, showToast } from '../state.js';

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function buildShareCardCanvas(snapshotCanvas, state, logoImg = null) {
  const W = 720;
  const H = 1040;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const chassis = getChassis(state.save.activeChassisId || 'hatchback');
  const mods = getActiveChassisMods(chassis.id);
  const customLogo = state.save.customLogo || {};
  const brandName = customLogo.brandName || '黑心車廠';

  const unlockedModCount = NINE_MOD_CATEGORY_KEYS.reduce((sum, key) => {
    const arr = state.save.unlockedMods && state.save.unlockedMods[key];
    return sum + (Array.isArray(arr) ? arr.length : 0);
  }, 0);
  const totalModItems = getTotalModItemCount();
  const buildValue = calculateBuildValue(chassis, mods);
  const totalVictims = (state.save.stats && state.save.stats.totalVictims) || 0;
  const bestShift = (state.save.stats && state.save.stats.bestShiftEarnings) || 0;
  const pRep = state.save.personalRep || 0;
  const pRank = getPersonalRepRank(pRep).title;
  const titleStr = getPlayerTitle(buildValue, totalVictims, unlockedModCount);
  const rareIds = Array.isArray(state.save.inventoryRareParts) ? state.save.inventoryRareParts : [];

  // Warm retro garage poster backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1C1917');
  bg.addColorStop(0.5, '#292524');
  bg.addColorStop(1, '#111827');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Outer double gold-and-red border
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 10;
  ctx.strokeRect(20, 20, W - 40, H - 40);
  ctx.strokeStyle = '#C8372D';
  ctx.lineWidth = 4;
  ctx.strokeRect(34, 34, W - 68, H - 68);

  // Header brand + logo seal
  ctx.fillStyle = '#FDE68A';
  ctx.font = '800 22px "PingFang HK", "Noto Sans TC", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('有職業道德嘅黑心車房 · 晒車名片', 58, 86);

  ctx.fillStyle = '#FACC15';
  ctx.font = '900 44px "PingFang HK", "Noto Sans TC", sans-serif';
  ctx.fillText(brandName, 58, 138);

  // Custom logo seal (top right)
  if (logoImg) {
    ctx.drawImage(logoImg, W - 152, 54, 96, 96);
  } else {
    ctx.fillStyle = '#C8372D';
    ctx.beginPath();
    ctx.arc(W - 104, 102, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF3C7';
    ctx.font = '900 32px "PingFang HK", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(brandName.slice(0, 1), W - 104, 113);
    ctx.textAlign = 'left';
  }

  // Hero 3D car snapshot frame
  const sx = 54;
  const sy = 170;
  const sw = W - 108;
  const sh = 380;
  ctx.save();
  drawRoundRect(ctx, sx, sy, sw, sh, 20);
  ctx.clip();
  ctx.drawImage(snapshotCanvas, sx, sy, sw, sh);
  ctx.restore();

  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 5;
  drawRoundRect(ctx, sx, sy, sw, sh, 20);
  ctx.stroke();

  // Floating custom plate badge
  const plateStr = (mods.plate || 'HK 888').toUpperCase();
  ctx.fillStyle = mods.decal === 'gold_plate' ? '#FACC15' : '#F8FAFC';
  drawRoundRect(ctx, sx + 18, sy + sh - 54, 176, 40, 8);
  ctx.fill();
  ctx.strokeStyle = '#1C1917';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#1C1917';
  ctx.font = '900 24px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(plateStr, sx + 106, sy + sh - 26);

  // Car Name & Dynamic HK Title Pill + Personal Rep Rank
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FEF3C7';
  ctx.font = '900 36px "PingFang HK", "Noto Sans TC", sans-serif';
  ctx.fillText(chassis.name, 58, 608);

  const badgeText = `稱號：${titleStr}`;
  ctx.fillStyle = '#C8372D';
  drawRoundRect(ctx, 58, 628, 320, 48, 24);
  ctx.fill();
  ctx.fillStyle = '#FEF9C3';
  ctx.font = '900 24px "PingFang HK", "Noto Sans TC", sans-serif';
  ctx.fillText(badgeText, 80, 660);

  ctx.fillStyle = '#3F7E6A';
  drawRoundRect(ctx, 392, 628, 272, 48, 24);
  ctx.fill();
  ctx.fillStyle = '#FFFDF8';
  ctx.font = '800 20px "PingFang HK", "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`⭐ ${pRank} · 聲望 ${pRep}`, 528, 659);
  ctx.textAlign = 'left';

  // Stats Grid (2x2)
  const cards = [
    { label: '戰車總造價', value: `$${buildValue.toLocaleString()}` },
    { label: '改裝解鎖度', value: `${unlockedModCount} / ${totalModItems}` },
    { label: '服務（受害）車主', value: `${totalVictims} 位` },
    { label: '最高單場進帳', value: `$${bestShift.toLocaleString()}` },
  ];
  cards.forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = 56 + col * 312;
    const cy = 702 + row * 94;
    ctx.fillStyle = 'rgba(255, 248, 231, 0.1)';
    drawRoundRect(ctx, cx, cy, 296, 80, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#D6D3D1';
    ctx.font = '700 18px "PingFang HK", sans-serif';
    ctx.fillText(item.label, cx + 18, cy + 30);
    ctx.fillStyle = '#FACC15';
    ctx.font = '900 30px ui-monospace, "PingFang HK", sans-serif';
    ctx.fillText(item.value, cx + 18, cy + 66);
  });

  // Rare trophies line
  const trophyText =
    rareIds.length > 0
      ? rareIds
          .slice(0, 4)
          .map((id) => {
            const d = getPartDef(id);
            return d ? d.name : id;
          })
          .join(' · ')
      : '暫未入手稀有改裝件';
  ctx.fillStyle = '#A8A29E';
  ctx.font = '700 18px "PingFang HK", sans-serif';
  ctx.fillText('★ 戰利品陳列：', 58, 922);
  ctx.fillStyle = '#FDE68A';
  ctx.font = '800 21px "PingFang HK", sans-serif';
  ctx.fillText(trophyText, 58, 956);

  // Footer slogan
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(254, 243, 199, 0.72)';
  ctx.font = '800 20px "PingFang HK", sans-serif';
  ctx.fillText('「拆到唔死人，就係好師傅」', W * 0.5, 998);
  return c;
}

export function renderShareCardModal(slot, sceneManager) {
  const state = getState();
  const snapshot = sceneManager.captureShowcaseSnapshot(612, 380);
  let cardCanvas = buildShareCardCanvas(snapshot, state, null);
  let dataUrl = cardCanvas.toDataURL('image/png');

  slot.innerHTML = `
    <div class="modal-backdrop overlay-backdrop">
      <div class="modal-card share-card-modal">
        <div class="overlay-head">
          <h2 class="modal-title" style="margin:0;">📸 晒車名片</h2>
          <button type="button" class="chip-btn" id="share-close-btn" aria-label="關閉">✕</button>
        </div>

        <div class="share-card-preview-wrap">
          <img id="share-card-img" class="share-card-img" src="${dataUrl}" alt="晒車名片" />
        </div>

        <div class="share-card-tip">💡 手機可直接長按圖片儲存相片，或者撳掣下載</div>

        <div class="modal-actions">
          <button type="button" class="btn btn-gold btn-block" id="share-download-btn">
            📥 分享 / 儲存名片
          </button>
        </div>
      </div>
    </div>
  `;

  // Re-composite once custom logo Image finishes decoding
  if (state.save.customLogo && state.save.customLogo.dataUrl) {
    const img = new Image();
    img.onload = () => {
      cardCanvas = buildShareCardCanvas(snapshot, state, img);
      dataUrl = cardCanvas.toDataURL('image/png');
      const imgEl = slot.querySelector('#share-card-img');
      if (imgEl) imgEl.src = dataUrl;
    };
    img.src = state.save.customLogo.dataUrl;
  }

  slot.querySelector('#share-close-btn').addEventListener('click', () => closeOverlayModal());

  slot.querySelector('#share-download-btn').addEventListener('click', async () => {
    try {
      if (navigator.canShare && cardCanvas.toBlob) {
        const blob = await new Promise((res) => cardCanvas.toBlob(res, 'image/png'));
        if (blob) {
          const file = new File([blob], 'shady-garage-card.png', { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ title: '有職業道德嘅黑心車房・晒車名片', files: [file] });
            return;
          }
        }
      }
    } catch {
      // User cancelled share or not supported — fall back to direct download link
    }
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `shady-garage-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('已匯出晒車名片圖片！');
  });
}
