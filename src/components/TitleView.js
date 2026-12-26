import { CHASSIS_LIST } from '../data/chassis.js';
import { renderChassisPreviewSvg } from './BlueprintCar.js';
import { hasExistingSave } from '../utils/storage.js';
import { getState, startFromTitle, setScreen, resetAllProgress, toggleMute } from '../state.js';

export function mountTitleView(container) {
  const state = getState();
  const hasSave = hasExistingSave();
  const previewChassis = hasSave
    ? CHASSIS_LIST.find((c) => c.id === state.save.activeChassisId) || CHASSIS_LIST[0]
    : CHASSIS_LIST[1];

  const root = document.createElement('div');
  root.className = 'screen title-screen';

  let resetArmed = false;

  root.innerHTML = `
    <span class="blueprint-corner tl"></span>
    <span class="blueprint-corner tr"></span>
    <span class="blueprint-corner bl"></span>
    <span class="blueprint-corner br"></span>

    <div class="title-topbar">
      <span>DWG // HK-GARAGE-01</span>
      <button type="button" class="icon-btn" id="title-mute-btn" aria-label="開關音效">
        ${state.save.settings.muted ? '🔇' : '🔊'}
      </button>
    </div>

    <div class="title-hero">
      <svg class="title-emblem" viewBox="0 0 140 108" aria-hidden="true">
        <path d="M 70 8 L 118 26 L 112 72 L 70 98 L 28 72 L 22 26 Z"
          fill="#162238" stroke="#FACC15" stroke-width="3" />
        <path d="M 70 16 L 110 31 L 105 68 L 70 90 L 35 68 L 30 31 Z"
          fill="none" stroke="#38BDF8" stroke-width="1.4" stroke-dasharray="4 3" />
        <!-- Crossed wrench & bolt -->
        <g transform="translate(70,52)">
          <rect x="-26" y="-5" width="52" height="10" rx="4" fill="#F97316" stroke="#0F172A" stroke-width="2" transform="rotate(-38)" />
          <circle cx="-18" cy="-14" r="9" fill="#0F172A" stroke="#F8FAFC" stroke-width="2.5" />
          <rect x="-25" y="-17" width="8" height="6" fill="#162238" transform="rotate(-38 -18 -14)" />
          <rect x="-26" y="-5" width="52" height="10" rx="4" fill="#38BDF8" stroke="#0F172A" stroke-width="2" transform="rotate(38)" />
          <polygon points="0,-10 9,-5 9,5 0,10 -9,5 -9,-5" fill="#FACC15" stroke="#0F172A" stroke-width="2" />
          <circle cx="0" cy="0" r="3" fill="#0F172A" />
        </g>
        <text x="70" y="106" text-anchor="middle" fill="#38BDF8" font-size="8.5" font-family="monospace" letter-spacing="1.5">STAGE 1 BUILD</text>
      </svg>

      <span class="title-kicker">第一階段試玩版・純程式碼藍圖</span>
      <h1 class="title-heading">
        有職業道德嘅<br /><span class="accent">黑心車房</span>
      </h1>
      <p class="title-tagline">
        冷氣音響可以拆，迫力氣袋咪亂掂！<br />趁車主唔覺意快手拆件，千祈唔好斷正。
      </p>
    </div>

    <div class="title-car-card">
      <span class="card-label">SPEC // ${previewChassis.id.toUpperCase()}</span>
      ${renderChassisPreviewSvg(previewChassis, { showMountCrosshairs: true })}
    </div>

    <div class="title-rules">
      <div class="rule-chip">
        <span class="rule-step">STEP 01</span>
        <span class="rule-title">長按拆件</span>
        <span class="rule-desc">得名同價錢，靠常識判斷安唔安全</span>
      </div>
      <div class="rule-chip">
        <span class="rule-step">STEP 02</span>
        <span class="rule-title">睇水縮手</span>
        <span class="rule-desc">彈出 ! 即刻放手扮抹車</span>
      </div>
      <div class="rule-chip">
        <span class="rule-step">STEP 03</span>
        <span class="rule-title">安全交車</span>
        <span class="rule-desc">唔炒車就袋錢收爆笑好評</span>
      </div>
    </div>

    <div class="title-actions">
      ${
        hasSave
          ? `
        <div class="save-summary">
          <span>現金 <strong>$${state.save.cash.toLocaleString()}</strong></span>
          <span>受害車主 <strong>${state.save.stats.totalVictims}</strong></span>
          <span>威望 <strong>${state.save.reputation}</strong></span>
        </div>
      `
          : ''
      }
      <button type="button" class="btn btn-primary btn-block" id="title-start-btn">
        ${hasSave ? '繼續開工整車' : '開始開工（揀起家戰車）'}
      </button>
      ${
        hasSave
          ? `
        <div class="title-secondary-row">
          <button type="button" class="btn btn-cyan btn-sm" style="flex:1" id="title-browse-chassis-btn">睇晒 7 款車型</button>
          <button type="button" class="btn btn-danger-ghost btn-sm" style="flex:1" id="title-reset-btn">重設存檔</button>
        </div>
      `
          : ''
      }
    </div>

    <div class="title-footnote">NO EXTERNAL ASSETS・LOCAL STORAGE AUTO-SAVE</div>
  `;

  container.innerHTML = '';
  container.appendChild(root);

  root.querySelector('#title-mute-btn').addEventListener('click', () => {
    toggleMute();
  });

  root.querySelector('#title-start-btn').addEventListener('click', () => {
    startFromTitle();
  });

  const browseBtn = root.querySelector('#title-browse-chassis-btn');
  if (browseBtn) {
    browseBtn.addEventListener('click', () => {
      setScreen('select_chassis');
    });
  }

  const resetBtn = root.querySelector('#title-reset-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (!resetArmed) {
        resetArmed = true;
        resetBtn.textContent = '再撳一次確認清空';
        window.setTimeout(() => {
          if (resetBtn.isConnected) {
            resetArmed = false;
            resetBtn.textContent = '重設存檔';
          }
        }, 3000);
        return;
      }
      resetAllProgress();
    });
  }

  return () => {};
}
