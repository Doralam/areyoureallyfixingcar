import { getChassis } from '../data/chassis.js';
import { getPartDef } from '../data/parts.js';

function renderWheelSvg(cx, cy, r, { isFront = false, wobble = false, rust = true } = {}) {
  const rimR = r * 0.6;
  const spokeColor = rust ? '#9A4A24' : '#38BDF8';
  const tireFill = '#0B1222';
  const wobClass = wobble ? 'wheel-wobble' : '';
  return `
    <g class="${wobClass}" data-wheel="${isFront ? 'front' : 'rear'}">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="${tireFill}" stroke="#F8FAFC" stroke-width="2.5" />
      <circle cx="${cx}" cy="${cy}" r="${r * 0.8}" fill="none" stroke="#334155" stroke-width="1.5" stroke-dasharray="5 3" />
      <circle cx="${cx}" cy="${cy}" r="${rimR}" fill="#1E293B" stroke="${spokeColor}" stroke-width="2" />
      <circle cx="${cx}" cy="${cy}" r="${r * 0.24}" fill="#FACC15" opacity="${rust ? '0.65' : '0.9'}" />
      ${[0, 72, 144, 216, 288]
        .map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x2 = cx + Math.cos(rad) * (rimR - 1.5);
          const y2 = cy + Math.sin(rad) * (rimR - 1.5);
          return `<line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${spokeColor}" stroke-width="2" />`;
        })
        .join('')}
      ${isFront && wobble ? `<path d="M ${cx - r - 6} ${cy - 4} Q ${cx - r - 10} ${cy + 2} ${cx - r - 5} ${cy + 8}" fill="none" stroke="#F97316" stroke-width="2" />` : ''}
      ${isFront && wobble ? `<path d="M ${cx + r + 6} ${cy - 4} Q ${cx + r + 10} ${cy + 2} ${cx + r + 5} ${cy + 8}" fill="none" stroke="#F97316" stroke-width="2" />` : ''}
    </g>
  `;
}

/**
 * Renders a rusty starter chassis industrial blueprint SVG for the 7-car picker and Title screen.
 */
export function renderChassisPreviewSvg(chassis, { showMountCrosshairs = true } = {}) {
  const m = chassis.mounts;
  const r = chassis.wheelRadius || 23;
  const rustMarkup = (chassis.rustPatches || [])
    .map(
      (p) => `
      <ellipse cx="${p.cx}" cy="${p.cy}" rx="${p.rx}" ry="${p.ry}"
        transform="rotate(${p.rot || 0} ${p.cx} ${p.cy})"
        fill="#9A4A24" opacity="0.72" />
      <ellipse cx="${p.cx + 2}" cy="${p.cy - 1}" rx="${p.rx * 0.55}" ry="${p.ry * 0.5}"
        transform="rotate(${p.rot || 0} ${p.cx} ${p.cy})"
        fill="#6B3117" opacity="0.65" />
    `,
    )
    .join('');

  const crosshairs = showMountCrosshairs
    ? ['spoiler', 'roofRack', 'headlight', 'logo', 'exhaust']
        .filter((k) => m[k])
        .map((k) => {
          const pt = m[k];
          return `
            <g opacity="0.58">
              <circle cx="${pt.x}" cy="${pt.y}" r="4" fill="none" stroke="#38BDF8" stroke-width="1" />
              <line x1="${pt.x - 6}" y1="${pt.y}" x2="${pt.x + 6}" y2="${pt.y}" stroke="#38BDF8" stroke-width="0.8" />
              <line x1="${pt.x}" y1="${pt.y - 6}" x2="${pt.x}" y2="${pt.y + 6}" stroke="#38BDF8" stroke-width="0.8" />
            </g>
          `;
        })
        .join('')
    : '';

  const softTopMarkup = chassis.softTopPath
    ? `
      <path d="${chassis.softTopPath}" fill="#475569" stroke="#F8FAFC" stroke-width="1.8" />
      <path d="M 118 81 L 146 77 L 148 84 L 120 88 Z" fill="#CBD5E1" stroke="#64748B" stroke-width="0.9" />
      <path d="M 158 76 L 182 82 L 179 88 L 155 82 Z" fill="#CBD5E1" stroke="#64748B" stroke-width="0.9" />
    `
    : '';

  const spareMarkup = chassis.spareTireOnRear
    ? `<rect x="${m.rearSpareTire.x - 5}" y="${m.rearSpareTire.y - 18}" width="11" height="34" rx="4" fill="#1E293B" stroke="#9A4A24" stroke-width="2" />`
    : '';

  return `
    <svg viewBox="0 0 360 190" role="img" aria-label="${chassis.name} 藍圖">
      <!-- Blueprint ground & dimension rulers -->
      <line x1="20" y1="158" x2="340" y2="158" stroke="#38BDF8" stroke-width="1.2" opacity="0.55" />
      <line x1="${m.rearWheel.x}" y1="162" x2="${m.rearWheel.x}" y2="174" stroke="#38BDF8" stroke-width="1" opacity="0.65" />
      <line x1="${m.frontWheel.x}" y1="162" x2="${m.frontWheel.x}" y2="174" stroke="#38BDF8" stroke-width="1" opacity="0.65" />
      <line x1="${m.rearWheel.x}" y1="169" x2="${m.frontWheel.x}" y2="169" stroke="#38BDF8" stroke-width="1" stroke-dasharray="4 3" opacity="0.7" />
      <text x="${(m.rearWheel.x + m.frontWheel.x) / 2}" y="182" text-anchor="middle" fill="#38BDF8" font-size="9" font-family="monospace" opacity="0.8">WB ${m.frontWheel.x - m.rearWheel.x}0mm</text>

      <!-- Exhaust tailpipe -->
      <rect x="${m.exhaust.x - 8}" y="${m.exhaust.y - 3}" width="12" height="5" rx="1.5" fill="#64748B" stroke="#9A4A24" stroke-width="1.2" />

      <!-- Rear spare tire for SUV -->
      ${spareMarkup}

      <!-- Main rusty body silhouette -->
      <path d="${chassis.bodyPath}" fill="#283548" stroke="#F8FAFC" stroke-width="2.4" stroke-linejoin="round" />

      <!-- Greenhouse windows -->
      <path d="${chassis.greenhousePath}" fill="#0B192E" stroke="#38BDF8" stroke-width="1.6" />
      ${chassis.windowSplitX ? `<line x1="${chassis.windowSplitX}" y1="62" x2="${chassis.windowSplitX + 4}" y2="94" stroke="#F8FAFC" stroke-width="2" />` : ''}

      <!-- Convertible taped soft top -->
      ${softTopMarkup}

      <!-- Body lines -->
      <path d="${chassis.beltlinePath}" fill="none" stroke="#94A3B8" stroke-width="1.2" opacity="0.7" />
      <path d="${chassis.trimPath}" fill="none" stroke="#F8FAFC" stroke-width="1.5" opacity="0.45" />

      <!-- Rust patches -->
      ${rustMarkup}

      <!-- Cracked headlight -->
      <rect x="${m.headlight.x - 4}" y="${m.headlight.y - 5}" width="11" height="9" rx="2.5" fill="#FEF08A" opacity="0.78" stroke="#F8FAFC" stroke-width="1" />
      <path d="M ${m.headlight.x} ${m.headlight.y - 4} L ${m.headlight.x + 3} ${m.headlight.y} L ${m.headlight.x - 1} ${m.headlight.y + 3}" stroke="#0F172A" stroke-width="1.1" fill="none" />

      <!-- Taillight -->
      <rect x="${m.taillight.x - 4}" y="${m.taillight.y - 4}" width="6" height="10" rx="2" fill="#EF4444" opacity="0.82" />

      <!-- Front badge placeholder -->
      <circle cx="${m.logo.x - 2}" cy="${m.logo.y}" r="3.5" fill="none" stroke="#FACC15" stroke-width="1.3" />

      <!-- Wheels -->
      ${renderWheelSvg(m.rearWheel.x, m.rearWheel.y, r, { rust: true })}
      ${renderWheelSvg(m.frontWheel.x, m.frontWheel.y, r, { isFront: true, rust: true })}

      <!-- Mount crosshairs -->
      ${crosshairs}
    </svg>
  `;
}

// Slot anchor coords inside viewBox="0 0 360 276" for leader lines from the 4+4 overlay cards
const CALLOUT_ANCHORS = [
  { x: 46, y: 58 },
  { x: 135, y: 58 },
  { x: 225, y: 58 },
  { x: 314, y: 58 },
  { x: 46, y: 220 },
  { x: 135, y: 220 },
  { x: 225, y: 220 },
  { x: 314, y: 220 },
];

// Translates a chassis mount (viewBox 360x190) into the X-ray SVG bay (translated down by y+43)
function mountToXray(chassis, mountKey) {
  const m = chassis.mounts[mountKey] || chassis.mounts.hood;
  return {
    x: m.x,
    y: m.y + 42,
  };
}

/**
 * Renders the central X-ray blueprint car SVG + dashed leader lines to all 8 callout cards.
 */
export function renderXrayCarSvg(customerCar, shiftParts, holdingSlotIndex = null) {
  const chassis = getChassis(customerCar.chassisRef);
  const m = chassis.mounts;
  const r = chassis.wheelRadius || 23;

  const lugnutSlot = shiftParts.find((p) => p.partId === 'wheel_lugnut');
  const lugnutsGone = lugnutSlot ? lugnutSlot.lugnutsRemoved : 0;
  const wheelWobbling = lugnutsGone >= 2;

  const leftLight = shiftParts.find((p) => p.partId === 'headlight_left');
  const rightLight = shiftParts.find((p) => p.partId === 'headlight_right');
  const leftGone = Boolean(leftLight && leftLight.removed);
  const rightGone = Boolean(rightLight && rightLight.removed);
  const bothLightsGone = leftGone && rightGone;

  const logoGone = shiftParts.some(
    (p) =>
      p.removed &&
      ['front_logo', 'red_emblem', 'gtr_badge', 'gold_horse_badge'].includes(p.partId),
  );

  const leaderLines = shiftParts
    .map((slot, idx) => {
      const def = getPartDef(slot.partId);
      if (!def) return '';
      const from = CALLOUT_ANCHORS[idx] || CALLOUT_ANCHORS[0];
      const to = mountToXray(chassis, def.mountKey);
      const isActive = holdingSlotIndex === idx;
      const stroke = slot.removed
        ? 'rgba(100,116,139,0.28)'
        : isActive
          ? '#F97316'
          : def.isRare
            ? '#FACC15'
            : '#38BDF8';
      const opacity = slot.removed ? '0.45' : isActive ? '1' : '0.68';
      return `
        <g opacity="${opacity}">
          <line x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}"
            stroke="${stroke}" stroke-width="${isActive ? '2' : '1.15'}" stroke-dasharray="3.5 2.5" />
          <circle cx="${to.x}" cy="${to.y}" r="${isActive ? '4.5' : '3'}" fill="${stroke}" />
        </g>
      `;
    })
    .join('');

  const bodyFill = customerCar.isPanda ? '#1E293B' : `${customerCar.paint}22`;
  const lowerTrim = customerCar.isPanda
    ? `<rect x="44" y="114" width="276" height="18" rx="4" fill="#0F172A" opacity="0.88" />`
    : '';

  const exoticWing = customerCar.isExotic
    ? `<path d="M 42 84 L 58 84 L 54 96 L 44 96 Z" fill="#EF4444" stroke="#F8FAFC" stroke-width="1.4" opacity="0.9" />`
    : '';

  const headlightBeam = !bothLightsGone
    ? `<polygon points="${m.headlight.x + 8},${m.headlight.y - 4} 358,${m.headlight.y - 18} 358,${m.headlight.y + 18} ${m.headlight.x + 8},${m.headlight.y + 4}"
        fill="#FEF08A" opacity="${leftGone || rightGone ? '0.1' : '0.2'}" />`
    : '';

  const lugDotsOnWheel = [0, 72, 144, 216, 288]
    .map((deg, idx) => {
      const rad = (deg * Math.PI) / 180;
      const bx = m.frontWheel.x + Math.cos(rad) * 7.5;
      const by = m.frontWheel.y + Math.sin(rad) * 7.5;
      const gone = idx < lugnutsGone;
      return `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="2.2"
        fill="${gone ? 'none' : '#FACC15'}"
        stroke="${gone ? '#EF4444' : '#0F172A'}" stroke-width="1" />`;
    })
    .join('');

  const brakeSlot = shiftParts.find((p) => p.partId === 'brake_pads');
  const brakeGone = Boolean(brakeSlot && brakeSlot.removed);

  return `
    <svg class="xray-svg" viewBox="0 0 360 276" preserveAspectRatio="xMidYMid meet" aria-label="${customerCar.name} X 光透視藍圖">
      <!-- Leader lines underneath or over car -->
      ${leaderLines}

      <!-- Subtle X-Ray Blueprint Car Frame (shifted down +42) -->
      <g transform="translate(0, 42)">
        <!-- Floor reference line -->
        <line x1="18" y1="158" x2="342" y2="158" stroke="#38BDF8" stroke-width="1" stroke-dasharray="6 4" opacity="0.45" />

        <!-- Headlight beam -->
        ${headlightBeam}

        <!-- Exhaust pipe -->
        <rect x="${m.exhaust.x - 10}" y="${m.exhaust.y - 3}" width="16" height="6" rx="2" fill="#334155" stroke="#38BDF8" stroke-width="1.2" />

        ${exoticWing}

        <!-- Car outer contour -->
        <path d="${chassis.bodyPath}" fill="${bodyFill}" stroke="${customerCar.paint}" stroke-width="2.5" stroke-linejoin="round" />
        ${lowerTrim}

        <!-- X-Ray internal structural ribs -->
        <path d="${chassis.greenhousePath}" fill="rgba(15,23,42,0.72)" stroke="#38BDF8" stroke-width="1.4" opacity="0.85" />
        <line x1="132" y1="95" x2="132" y2="128" stroke="#38BDF8" stroke-width="0.9" stroke-dasharray="3 2" opacity="0.45" />
        <line x1="230" y1="95" x2="230" y2="128" stroke="#38BDF8" stroke-width="0.9" stroke-dasharray="3 2" opacity="0.45" />

        <!-- Internal engine/AC schematic -->
        <rect x="${m.hood.x - 26}" y="${m.hood.y + 4}" width="42" height="22" rx="4"
          fill="rgba(56,189,248,0.12)" stroke="#38BDF8" stroke-width="1.1" stroke-dasharray="2 2" />
        <circle cx="${m.hood.x - 12}" cy="${m.hood.y + 15}" r="6" fill="none" stroke="#38BDF8" stroke-width="1" />
        <circle cx="${m.hood.x + 4}" cy="${m.hood.y + 15}" r="4.5" fill="none" stroke="#F97316" stroke-width="1" />

        <!-- Steering shaft schematic -->
        <line x1="214" y1="88" x2="248" y2="108" stroke="#94A3B8" stroke-width="2.5" stroke-linecap="round" opacity="0.7" />

        <!-- Headlights status -->
        <rect x="${m.headlight.x - 4}" y="${m.headlight.y - 6}" width="11" height="11" rx="3"
          fill="${bothLightsGone ? '#1E293B' : leftGone || rightGone ? '#F59E0B' : '#FEF08A'}"
          stroke="${bothLightsGone ? '#EF4444' : '#F8FAFC'}" stroke-width="1.2" />
        ${leftGone || rightGone ? `<text x="${m.headlight.x + 2}" y="${m.headlight.y + 3}" text-anchor="middle" fill="#EF4444" font-size="9" font-weight="bold">${bothLightsGone ? 'X' : '!'}</text>` : ''}

        <!-- Taillight -->
        <rect x="${m.taillight.x - 4}" y="${m.taillight.y - 4}" width="6" height="11" rx="2" fill="#EF4444" opacity="0.88" />

        <!-- Front Emblem status -->
        <circle cx="${m.logo.x - 2}" cy="${m.logo.y}" r="4.2"
          fill="${logoGone ? 'none' : '#FACC15'}"
          stroke="${logoGone ? '#EF4444' : '#0F172A'}" stroke-width="1.2"
          ${logoGone ? 'stroke-dasharray="2 1.5"' : ''} />

        <!-- Brake caliper indicator inside front wheel -->
        ${brakeGone ? `<text x="${m.frontWheel.x}" y="${m.frontWheel.y - r - 5}" text-anchor="middle" fill="#EF4444" font-size="9" font-weight="900">缺迫力!</text>` : ''}

        <!-- Wheels (front wheel visibly wobbles when lugnuts >= 2) -->
        ${renderWheelSvg(m.rearWheel.x, m.rearWheel.y, r, { rust: false })}
        <g class="${wheelWobbling ? 'wheel-wobble' : ''}">
          ${renderWheelSvg(m.frontWheel.x, m.frontWheel.y, r, { isFront: true, wobble: false, rust: false })}
          ${lugDotsOnWheel}
        </g>

        <!-- Wobble warning cue arrow when 2+ lugnuts gone -->
        ${wheelWobbling ? `<text x="${m.frontWheel.x}" y="${m.frontWheel.y + r + 13}" text-anchor="middle" fill="#F97316" font-size="9.5" font-weight="900">吱呀…個轆鬆鬆哋!</text>` : ''}
      </g>

      <!-- Subtle center tag -->
      <text x="180" y="272" text-anchor="middle" fill="#38BDF8" font-size="8.5" font-family="monospace" opacity="0.55">X-RAY CHASSIS :: ${customerCar.chassisRef.toUpperCase()} :: ${customerCar.id.toUpperCase()}</text>
    </svg>
  `;
}
