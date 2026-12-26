function renderCustomerAccessory(customer, aiState) {
  const { visual } = customer;
  const isWatching = aiState === 'watching' || aiState === 'fakeout_peek';

  if (visual.prop === 'paper') {
    // 馬經 newspaper
    return isWatching
      ? `<rect x="-32" y="26" width="22" height="14" rx="2" fill="#F8FAFC" stroke="#475569" stroke-width="1.2" transform="rotate(-12 -21 33)" />`
      : `<g transform="rotate(8 14 20)">
          <rect x="-28" y="-2" width="32" height="24" rx="2" fill="#FEF3C7" stroke="#92400E" stroke-width="1.4" />
          <line x1="-24" y1="5" x2="0" y2="5" stroke="#92400E" stroke-width="1.2" />
          <line x1="-24" y1="10" x2="-4" y2="10" stroke="#B45309" stroke-width="1" />
          <text x="-12" y="18" text-anchor="middle" fill="#78350F" font-size="6.5" font-weight="900">馬經</text>
        </g>`;
  }

  if (visual.prop === 'cap') {
    return `
      <path d="M -16 -24 C -16 -36 16 -36 16 -24 Z" fill="#0284C7" stroke="#0F172A" stroke-width="1.4" />
      <rect x="-24" y="-25" width="16" height="4" rx="2" fill="#38BDF8" stroke="#0F172A" stroke-width="1.2" />
      ${!isWatching ? `<rect x="-26" y="4" width="11" height="18" rx="2" fill="#1E293B" stroke="#38BDF8" stroke-width="1.2" />` : ''}
    `;
  }

  if (visual.prop === 'shades') {
    return `
      <rect x="-12" y="-19" width="10" height="6" rx="1.5" fill="#020617" stroke="#FACC15" stroke-width="1" />
      <rect x="2" y="-19" width="10" height="6" rx="1.5" fill="#020617" stroke="#FACC15" stroke-width="1" />
      <line x1="-2" y1="-16" x2="2" y2="-16" stroke="#FACC15" stroke-width="1" />
      <path d="M -9 4 Q 0 12 9 4" fill="none" stroke="#FACC15" stroke-width="2" />
    `;
  }

  // Human CCTV: crossed arms + red surveillance eye glint
  return `
    <rect x="-18" y="8" width="36" height="9" rx="4" fill="#7F1D1D" stroke="#0F172A" stroke-width="1.4" />
    <circle cx="-6" cy="-16" r="2.2" fill="#EF4444" />
    <circle cx="6" cy="-16" r="2.2" fill="#EF4444" />
  `;
}

export function getCustomerStateBadge(aiState) {
  switch (aiState) {
    case 'away':
      return { text: '行開咗・快手！', cls: 'is-safe' };
    case 'distracted':
      return { text: '冇望住・拆得', cls: 'is-safe' };
    case 'warning':
      return { text: '! 準備望過嚟', cls: 'is-warn' };
    case 'fakeout_warning':
      return { text: '! 有古怪快縮手', cls: 'is-warn' };
    case 'fakeout_peek':
      return { text: '陰濕伸頭！', cls: 'is-danger' };
    case 'watching':
    default:
      return { text: '𥄫實你！快放手', cls: 'is-danger' };
  }
}

export function renderGarageSupervisorSvg(customer, aiState, mechanicPose = 'idle') {
  const isWatching = aiState === 'watching' || aiState === 'fakeout_peek';
  const isWarning = aiState === 'warning' || aiState === 'fakeout_warning';

  const eyeShift = isWatching ? -3.5 : 3;
  const poseClass = `pose-${aiState}`;
  const mechClass = `pose-${mechanicPose}`;

  const lampColor = isWatching ? '#EF4444' : isWarning ? '#F97316' : '#38BDF8';

  return `
    <svg class="supervisor-svg" viewBox="0 0 360 176" preserveAspectRatio="xMidYMax slice" aria-label="車房監工畫面">
      <!-- Workshop wall & corrugated shutter (鐵閘) -->
      <rect x="0" y="0" width="360" height="176" fill="#132035" />
      <rect x="18" y="24" width="168" height="114" fill="#1E293B" stroke="#334155" stroke-width="2" />
      ${[38, 52, 66, 80, 94, 108, 122]
        .map((y) => `<line x1="20" y1="${y}" x2="184" y2="${y}" stroke="#0F172A" stroke-width="2" opacity="0.6" />`)
        .join('')}

      <!-- HK Garage Plaque -->
      <rect x="202" y="34" width="102" height="28" rx="4" fill="#0F172A" stroke="#F97316" stroke-width="1.8" />
      <text x="253" y="52" text-anchor="middle" fill="#FACC15" font-size="13" font-weight="900" letter-spacing="2">有記車房</text>

      <!-- Hanging industrial lamp -->
      <line x1="178" y1="0" x2="178" y2="20" stroke="#94A3B8" stroke-width="2" />
      <path d="M 160 28 L 196 28 L 188 18 L 168 18 Z" fill="#334155" stroke="#94A3B8" stroke-width="1.2" />
      <polygon points="160,28 196,28 242,140 112,140" fill="${lampColor}" opacity="${isWatching ? '0.14' : '0.08'}" />

      <!-- Red rolling toolbox -->
      <rect x="12" y="96" width="52" height="46" rx="4" fill="#B91C1C" stroke="#0F172A" stroke-width="2" />
      <rect x="16" y="103" width="44" height="8" rx="1.5" fill="#991B1B" />
      <rect x="16" y="115" width="44" height="8" rx="1.5" fill="#991B1B" />
      <rect x="16" y="127" width="44" height="8" rx="1.5" fill="#991B1B" />
      <circle cx="22" cy="144" r="4" fill="#0F172A" />
      <circle cx="54" cy="144" r="4" fill="#0F172A" />

      <!-- Concrete floor & yellow/black caution stripe -->
      <rect x="0" y="138" width="360" height="38" fill="#0F172A" />
      <rect x="0" y="138" width="360" height="10" fill="#FACC15" />
      ${[0, 32, 64, 96, 128, 160, 192, 224, 256, 288, 320, 352]
        .map((x) => `<polygon points="${x},138 ${x + 14},138 ${x + 4},148 ${x - 10},148" fill="#0F172A" />`)
        .join('')}

      <!-- Right doorway frame (for Human CCTV peeking) -->
      <rect x="338" y="24" width="22" height="114" fill="#09101E" stroke="#334155" stroke-width="1.5" />

      <!-- Sightline cone when customer is watching / peeking -->
      <polygon class="sightline-cone ${isWatching ? 'is-active' : ''}"
        points="248,96 76,68 76,142"
        fill="#EF4444" opacity="0.22" />

      <!-- Mechanic (Left side) -->
      <g class="mechanic-actor ${mechClass}" transform="translate(114, 114)">
        <!-- Legs -->
        <rect x="-13" y="22" width="10" height="24" rx="3" fill="#1E3A8A" stroke="#0F172A" stroke-width="1.5" />
        <rect x="3" y="22" width="10" height="24" rx="3" fill="#1E3A8A" stroke="#0F172A" stroke-width="1.5" />
        <!-- Overalls torso -->
        <rect x="-16" y="-2" width="32" height="28" rx="7" fill="#F97316" stroke="#0F172A" stroke-width="1.8" />
        <rect x="-10" y="2" width="20" height="14" rx="3" fill="#1D4ED8" stroke="#0F172A" stroke-width="1.2" />
        <!-- Head -->
        <circle cx="0" cy="-16" r="14" fill="#FCD3A1" stroke="#0F172A" stroke-width="1.8" />
        <!-- Hair & cap -->
        <path d="M -14 -20 C -14 -33 14 -33 14 -20 Z" fill="#0F172A" />
        <rect x="-2" y="-22" width="19" height="4" rx="2" fill="#F97316" stroke="#0F172A" stroke-width="1.1" />
        <!-- Eyes -->
        <circle cx="4" cy="-15" r="2" fill="#0F172A" />
        <circle cx="10" cy="-15" r="2" fill="#0F172A" />

        ${
          mechanicPose === 'working'
            ? `
          <g transform="translate(18, 6)">
            <rect x="-4" y="-4" width="24" height="6" rx="2" fill="#CBD5E1" stroke="#0F172A" stroke-width="1.2" transform="rotate(-18)" />
            <circle cx="18" cy="-8" r="5" fill="#FACC15" opacity="0.85" />
            <text x="12" y="-24" fill="#38BDF8" font-size="10" font-weight="900">拆!</text>
          </g>
        `
            : mechanicPose === 'caught'
              ? `
          <line x1="-16" y1="0" x2="-24" y2="-22" stroke="#F97316" stroke-width="6" stroke-linecap="round" />
          <line x1="16" y1="0" x2="24" y2="-22" stroke="#F97316" stroke-width="6" stroke-linecap="round" />
          <ellipse cx="0" cy="-8" rx="4" ry="5" fill="#0F172A" />
          <text x="-20" y="-32" fill="#38BDF8" font-size="11" font-weight="900">汗</text>
        `
              : `
          <!-- Idle pretending to wipe/check clipboard -->
          <rect x="13" y="4" width="13" height="16" rx="2" fill="#F8FAFC" stroke="#0F172A" stroke-width="1.2" />
          <line x1="16" y1="9" x2="23" y2="9" stroke="#38BDF8" stroke-width="1.5" />
          <line x1="16" y1="13" x2="23" y2="13" stroke="#94A3B8" stroke-width="1.5" />
        `
        }
      </g>

      <!-- Customer AI Actor (Right side) -->
      <g class="customer-actor ${poseClass}" transform="translate(264, 114)">
        <!-- Legs -->
        <rect x="-12" y="22" width="9" height="24" rx="3" fill="#0F172A" stroke="#334155" stroke-width="1.2" />
        <rect x="3" y="22" width="9" height="24" rx="3" fill="#0F172A" stroke="#334155" stroke-width="1.2" />
        <!-- Shirt -->
        <rect x="-17" y="-2" width="34" height="28" rx="7" fill="${customer.visual.shirt}" stroke="#0F172A" stroke-width="1.8" />
        <!-- Head -->
        <circle cx="0" cy="-16" r="14" fill="#F5C79B" stroke="#0F172A" stroke-width="1.8" />
        <!-- Hair -->
        <path d="M -14 -20 C -13 -32 13 -32 14 -20 C 8 -23 -8 -23 -14 -20 Z" fill="${customer.visual.hair}" />
        <!-- Eyes looking left when watching, right when distracted -->
        <circle cx="${-5 + eyeShift * 0.5}" cy="-16" r="2.1" fill="#0F172A" />
        <circle cx="${5 + eyeShift * 0.5}" cy="-16" r="2.1" fill="#0F172A" />
        <!-- Eyebrow tension -->
        ${isWatching ? `<line x1="-10" y1="-21" x2="-2" y2="-19" stroke="#0F172A" stroke-width="1.8" /><line x1="2" y1="-19" x2="10" y2="-21" stroke="#0F172A" stroke-width="1.8" />` : ''}
        <!-- Mouth -->
        <path d="${isWatching ? 'M -5 -9 L 5 -9' : 'M -4 -9 Q 0 -6 4 -9'}" stroke="#0F172A" stroke-width="1.6" fill="none" />
        <!-- Archetype accessory -->
        ${renderCustomerAccessory(customer, aiState)}
      </g>
    </svg>
  `;
}
