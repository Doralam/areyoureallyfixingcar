// Stage 3 Custom Logo Maker Modal (200x200 touch-safe canvas + 6 clip frames + metallic sheen + brand name)
import { soundManager } from '../audio/SoundManager.js';
import { getState, saveCustomLogo, closeOverlayModal } from '../state.js';

const LOGO_COLORS = [
  { hex: '#FACC15', label: '金' },
  { hex: '#38BDF8', label: '青' },
  { hex: '#EF4444', label: '紅' },
  { hex: '#F8FAFC', label: '白' },
  { hex: '#0F172A', label: '黑' },
  { hex: '#F97316', label: '橙' },
];

const BRUSH_SIZES = [
  { size: 4, label: '幼' },
  { size: 9, label: '中' },
  { size: 16, label: '粗' },
];

const FRAME_OPTIONS = [
  { id: 'shield', label: '波子盾' },
  { id: 'circle', label: '圓徽章' },
  { id: 'oval', label: '橢圓框' },
  { id: 'hex', label: '六角甲' },
  { id: 'wings', label: '飛翼章' },
  { id: 'none', label: '無框' },
];

function traceFramePath(ctx, frame, size) {
  const s = size;
  const c = s * 0.5;
  ctx.beginPath();
  if (frame === 'circle') {
    ctx.arc(c, c, s * 0.43, 0, Math.PI * 2);
  } else if (frame === 'oval') {
    ctx.ellipse(c, c, s * 0.46, s * 0.34, 0, 0, Math.PI * 2);
  } else if (frame === 'hex') {
    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const x = c + Math.cos(a) * s * 0.44;
      const y = c + Math.sin(a) * s * 0.44;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  } else if (frame === 'shield') {
    ctx.moveTo(c, s * 0.08);
    ctx.lineTo(s * 0.88, s * 0.2);
    ctx.lineTo(s * 0.82, s * 0.62);
    ctx.quadraticCurveTo(c, s * 0.94, c, s * 0.94);
    ctx.quadraticCurveTo(s * 0.18, s * 0.62, s * 0.18, s * 0.62);
    ctx.lineTo(s * 0.12, s * 0.2);
    ctx.closePath();
  } else if (frame === 'wings') {
    ctx.moveTo(s * 0.04, s * 0.32);
    ctx.lineTo(s * 0.32, s * 0.36);
    ctx.arc(c, c, s * 0.25, Math.PI * 1.15, Math.PI * 1.85);
    ctx.lineTo(s * 0.96, s * 0.32);
    ctx.lineTo(s * 0.84, s * 0.56);
    ctx.lineTo(s * 0.72, s * 0.58);
    ctx.arc(c, c, s * 0.25, 0.2, Math.PI - 0.2);
    ctx.lineTo(s * 0.16, s * 0.56);
    ctx.closePath();
  } else {
    ctx.roundRect(s * 0.04, s * 0.04, s * 0.92, s * 0.92, s * 0.12);
  }
}

function buildCompositeLogoDataUrl(rawCanvas, frame, metallic) {
  const out = document.createElement('canvas');
  out.width = 256;
  out.height = 256;
  const ctx = out.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 256, 256);

  // Dark metallic plaque backing inside frame
  ctx.save();
  traceFramePath(ctx, frame, 256);
  ctx.clip();
  const bgGrad = ctx.createLinearGradient(0, 0, 256, 256);
  bgGrad.addColorStop(0, '#1E293B');
  bgGrad.addColorStop(0.5, '#0F172A');
  bgGrad.addColorStop(1, '#1E293B');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 256, 256);

  // Draw hand-painted art centered inside clip
  ctx.drawImage(rawCanvas, 18, 18, 220, 220);

  // Optional diagonal metallic sheen overlay
  if (metallic) {
    const sheen = ctx.createLinearGradient(0, 0, 256, 256);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.32, 'rgba(255,255,255,0.28)');
    sheen.addColorStop(0.45, 'rgba(255,255,255,0.05)');
    sheen.addColorStop(0.68, 'rgba(250,204,21,0.18)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 256, 256);
  }
  ctx.restore();

  // Crisp gold/chrome outer frame border
  if (frame !== 'none') {
    ctx.save();
    traceFramePath(ctx, frame, 256);
    ctx.lineWidth = 14;
    ctx.strokeStyle = metallic ? '#FACC15' : '#E2E8F0';
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#713F12';
    ctx.stroke();
    ctx.restore();
  }

  return out.toDataURL('image/png');
}

export function renderLogoMakerModal(slot, { onSaved = null } = {}) {
  const existing = getState().save.customLogo || {};
  let penColor = '#FACC15';
  let brushSize = 9;
  let eraser = false;
  let frame = existing.frame || 'shield';
  let metallic = existing.metallic !== false;
  let brandName = existing.brandName || '黑心車廠';
  const history = [];

  slot.innerHTML = `
    <div class="modal-backdrop overlay-backdrop">
      <div class="modal-card logo-maker-card">
        <div class="overlay-head">
          <h2 class="modal-title" style="margin:0;">✏️ 自畫車章工坊</h2>
          <button type="button" class="chip-btn" id="logo-close-btn" aria-label="關閉">✕</button>
        </div>

        <div class="logo-stage-row">
          <div class="logo-canvas-wrap">
            <canvas id="logo-draw-canvas" width="200" height="200"></canvas>
          </div>
          <div class="logo-preview-col">
            <span class="logo-mini-label">成品預覽</span>
            <canvas id="logo-preview-canvas" width="112" height="112"></canvas>
            <label class="logo-metallic-toggle">
              <input type="checkbox" id="logo-metallic-chk" ${metallic ? 'checked' : ''} />
              <span>金屬光澤</span>
            </label>
          </div>
        </div>

        <div class="logo-tool-row">
          <div class="logo-swatches">
            ${LOGO_COLORS.map(
              (c) => `<button type="button" class="logo-swatch ${c.hex === penColor ? 'is-active' : ''}" data-color="${c.hex}" title="${c.label}" style="background:${c.hex};"></button>`,
            ).join('')}
          </div>
          <div class="logo-brushes">
            ${BRUSH_SIZES.map(
              (b) => `<button type="button" class="logo-mini-btn ${b.size === brushSize ? 'is-active' : ''}" data-size="${b.size}">${b.label}</button>`,
            ).join('')}
          </div>
        </div>

        <div class="logo-tool-row">
          <button type="button" class="logo-mini-btn" id="logo-eraser-btn">🧽 擦膠</button>
          <button type="button" class="logo-mini-btn" id="logo-undo-btn">↩ 復原</button>
          <button type="button" class="logo-mini-btn" id="logo-clear-btn">🗑 清空</button>
        </div>

        <div class="logo-frame-strip">
          ${FRAME_OPTIONS.map(
            (f) => `<button type="button" class="logo-frame-btn ${f.id === frame ? 'is-active' : ''}" data-frame="${f.id}">${f.label}</button>`,
          ).join('')}
        </div>

        <div class="logo-brand-row">
          <label for="logo-brand-input">車廠品牌名（上限 10 字）</label>
          <input id="logo-brand-input" class="plate-input" type="text" maxlength="10" value="${brandName.replace(/"/g, '&quot;')}" placeholder="例如：MK超跑" />
        </div>

        <button type="button" class="btn btn-gold btn-block" id="logo-save-btn">
          ✅ 確認安裝上車頭＋車尾
        </button>
      </div>
    </div>
  `;

  const drawCanvas = slot.querySelector('#logo-draw-canvas');
  const drawCtx = drawCanvas.getContext('2d');
  const previewCanvas = slot.querySelector('#logo-preview-canvas');
  const previewCtx = previewCanvas.getContext('2d');

  function updatePreview() {
    const compositeUrl = buildCompositeLogoDataUrl(drawCanvas, frame, metallic);
    if (!compositeUrl || !previewCtx) return;
    const img = new Image();
    img.onload = () => {
      previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
      previewCtx.drawImage(img, 0, 0, previewCanvas.width, previewCanvas.height);
    };
    img.src = compositeUrl;
  }

  function pushHistory() {
    history.push(drawCanvas.toDataURL('image/png'));
    if (history.length > 18) history.shift();
  }

  // Load existing raw drawing if available
  if (existing.rawDrawUrl) {
    const img = new Image();
    img.onload = () => {
      drawCtx.clearRect(0, 0, 200, 200);
      drawCtx.drawImage(img, 0, 0, 200, 200);
      updatePreview();
    };
    img.src = existing.rawDrawUrl;
  } else {
    // Starter cute wrench/smiley doodle hint
    drawCtx.strokeStyle = '#FACC15';
    drawCtx.lineWidth = 8;
    drawCtx.lineCap = 'round';
    drawCtx.beginPath();
    drawCtx.arc(100, 100, 62, 0, Math.PI * 2);
    drawCtx.stroke();
    drawCtx.fillStyle = '#FACC15';
    drawCtx.font = '900 54px "PingFang HK", sans-serif';
    drawCtx.textAlign = 'center';
    drawCtx.textBaseline = 'middle';
    drawCtx.fillText('有', 100, 104);
    updatePreview();
  }

  let drawing = false;
  let lastPt = null;
  let lastSoundMs = 0;

  function canvasPoint(e) {
    const rect = drawCanvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 200,
      y: ((e.clientY - rect.top) / rect.height) * 200,
    };
  }

  function strokeTo(pt) {
    drawCtx.save();
    drawCtx.lineCap = 'round';
    drawCtx.lineJoin = 'round';
    drawCtx.lineWidth = brushSize;
    if (eraser) {
      drawCtx.globalCompositeOperation = 'destination-out';
      drawCtx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      drawCtx.globalCompositeOperation = 'source-over';
      drawCtx.strokeStyle = penColor;
    }
    drawCtx.beginPath();
    drawCtx.moveTo(lastPt.x, lastPt.y);
    drawCtx.lineTo(pt.x, pt.y);
    drawCtx.stroke();
    drawCtx.restore();
    lastPt = pt;
  }

  drawCanvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    soundManager.unlock();
    pushHistory();
    drawing = true;
    lastPt = canvasPoint(e);
    drawCanvas.setPointerCapture?.(e.pointerId);
    strokeTo(lastPt);
    soundManager.playBrushStroke();
  });

  drawCanvas.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    e.preventDefault();
    const pt = canvasPoint(e);
    strokeTo(pt);
    const now = performance.now();
    if (now - lastSoundMs > 95) {
      lastSoundMs = now;
      soundManager.playBrushStroke();
    }
  });

  const endStroke = () => {
    if (!drawing) return;
    drawing = false;
    lastPt = null;
    updatePreview();
  };
  drawCanvas.addEventListener('pointerup', endStroke);
  drawCanvas.addEventListener('pointercancel', endStroke);

  slot.querySelector('#logo-close-btn').addEventListener('click', () => closeOverlayModal());

  slot.querySelectorAll('[data-color]').forEach((btn) => {
    btn.addEventListener('click', () => {
      eraser = false;
      penColor = btn.dataset.color;
      slot.querySelectorAll('[data-color]').forEach((b) => b.classList.toggle('is-active', b === btn));
      slot.querySelector('#logo-eraser-btn')?.classList.remove('is-active');
    });
  });

  slot.querySelectorAll('[data-size]').forEach((btn) => {
    btn.addEventListener('click', () => {
      brushSize = Number(btn.dataset.size) || 9;
      slot.querySelectorAll('[data-size]').forEach((b) => b.classList.toggle('is-active', b === btn));
    });
  });

  slot.querySelector('#logo-eraser-btn').addEventListener('click', (e) => {
    eraser = !eraser;
    e.currentTarget.classList.toggle('is-active', eraser);
  });

  slot.querySelector('#logo-undo-btn').addEventListener('click', () => {
    if (history.length === 0) return;
    const prevUrl = history.pop();
    const img = new Image();
    img.onload = () => {
      drawCtx.clearRect(0, 0, 200, 200);
      drawCtx.drawImage(img, 0, 0, 200, 200);
      updatePreview();
    };
    img.src = prevUrl;
  });

  slot.querySelector('#logo-clear-btn').addEventListener('click', () => {
    pushHistory();
    drawCtx.clearRect(0, 0, 200, 200);
    updatePreview();
  });

  slot.querySelectorAll('[data-frame]').forEach((btn) => {
    btn.addEventListener('click', () => {
      frame = btn.dataset.frame;
      slot.querySelectorAll('[data-frame]').forEach((b) => b.classList.toggle('is-active', b === btn));
      updatePreview();
    });
  });

  slot.querySelector('#logo-metallic-chk').addEventListener('change', (e) => {
    metallic = Boolean(e.target.checked);
    updatePreview();
  });

  slot.querySelector('#logo-brand-input').addEventListener('input', (e) => {
    brandName = e.target.value;
  });

  slot.querySelector('#logo-save-btn').addEventListener('click', () => {
    const rawDrawUrl = drawCanvas.toDataURL('image/png');
    const dataUrl = buildCompositeLogoDataUrl(drawCanvas, frame, metallic);
    saveCustomLogo({ dataUrl, rawDrawUrl, frame, metallic, brandName });
    if (typeof onSaved === 'function') onSaved();
    closeOverlayModal();
  });
}
