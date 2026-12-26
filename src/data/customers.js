// 4 Customer AI archetypes with authentic HK Cantonese lines, stealth timings, and 3D miniature styling

export const CUSTOMERS = {
  uncle: {
    id: 'uncle',
    name: '佛系阿叔',
    tier: 1,
    badge: 'Lv.1',
    shiftSeconds: 48,
    startsWatching: false,
    distractedRange: [5.6, 9.0],
    warningSec: 1.35,
    watchingRange: [1.8, 2.5],
    obviousSpotChance: 0,
    introLine: '師傅唔該幫阿叔整好架車，我去旁邊睇下馬經先。',
    idleBubbles: [
      '今日第六場邊隻冷門好呢…',
      '師傅你慢慢整，我覆個孫先。',
      '唉，又加煙價，睇下波經先。',
    ],
    warningBubbles: [
      '咦？師傅整緊乜呀？',
      '（阿叔放低份馬經想望過嚟！）',
    ],
    watchingBubbles: [
      '冇事呀？繼續抹車啦。',
      '好唔好飲啖茶呀師傅？',
    ],
    caughtLines: [
      '喂後生仔！你攞住支扳手拆我乜嘢呀？',
      '阿叔雖然老花，但未盲㗎！你偷緊我零件！',
    ],
    reviewerName: '陳伯（老街坊）',
    visual: {
      skin: '#F0C095',
      hair: '#D6D3D1',
      shirt: '#6B7280',
      pants: '#334155',
      accent: '#D97706',
      propType: 'paper',
    },
  },
  enthusiast: {
    id: 'enthusiast',
    name: '醒目車迷',
    tier: 2,
    badge: 'Lv.2',
    shiftSeconds: 42,
    startsWatching: false,
    distractedRange: [3.3, 5.8],
    warningSec: 1.05,
    watchingRange: [2.0, 2.8],
    obviousSpotChance: 0.85,
    introLine: '師傅呢架我落重本養㗎，幫手整靚啲唔好少咗嘢呀！',
    idleBubbles: [
      '呢架我落重本改㗎…',
      '上討論區睇吓套鈴價先。',
      '影張相打卡放 IG 先。',
    ],
    warningBubbles: [
      '等陣，我睇吓個車頭先！',
      '（收起電話準備望過嚟！）',
    ],
    watchingBubbles: [
      '小心唔好刮花我個原裝位！',
      '你冇亂拆我啲靚料啩？',
    ],
    caughtLines: [
      '喂！我認得呢個零件！你想偷拆我寶貝車？',
      '當場斷正！放上網唱爆你間黑心車房！',
    ],
    handoverCaughtLines: [
      '等陣！我個「{part}」去咗邊呀？！唔好以為我睇唔出！',
      '收工？望一眼就知唔見咗「{part}」！快啲賠錢！',
    ],
    reviewerName: '阿朗（JDM 痴）',
    visual: {
      skin: '#F1C6A0',
      hair: '#1C1917',
      shirt: '#2563EB',
      pants: '#292524',
      accent: '#FACC15',
      propType: 'cap_phone',
    },
  },
  rich_kid: {
    id: 'rich_kid',
    name: '奄尖富二代',
    tier: 3,
    badge: 'Lv.3',
    shiftSeconds: 38,
    startsWatching: false,
    distractedRange: [2.2, 3.7],
    warningSec: 0.9,
    watchingRange: [2.1, 3.0],
    obviousSpotChance: 0.25,
    introLine: 'Bro 我趕時間去中環，快手整好唔好搞花我架戰車！',
    idleBubbles: [
      'Bro 我趕住去中環食飯。',
      '又係銀行啲人打嚟，煩死。',
      '整完記得幫我抹立立令。',
    ],
    warningBubbles: [
      'Hey！你做緊咩咁響呀？',
      '（神經質準備擰返轉頭！）',
    ],
    watchingBubbles: [
      '唔好整爛喎，賠到你破產。',
      '我睇實㗎，快手少少啦。',
    ],
    caughtLines: [
      'What？！你拆緊我部車？！Call 我律師！',
      '好大膽！竟然當住我面郁手！報警呀！',
    ],
    handoverCaughtLines: [
      'Excuse me？我架車點解少咗個「{part}」㗎？',
    ],
    reviewerName: 'Ken少（中環）',
    visual: {
      skin: '#F3CCA9',
      hair: '#292524',
      shirt: '#9A3412',
      pants: '#E7E5E4',
      accent: '#FACC15',
      propType: 'shades',
    },
  },
  cctv: {
    id: 'cctv',
    name: '人肉 CCTV',
    tier: 4,
    badge: 'Lv.4',
    shiftSeconds: 35,
    startsWatching: true,
    watchingRange: [2.9, 5.0],
    awayRange: [2.7, 4.6],
    warningSec: 0.9,
    fakeoutChance: 0.5,
    fakeoutWarningSec: 0.62,
    fakeoutPeekSec: 1.5,
    obviousSpotChance: 0.3,
    introLine: '我就企喺呢度𥄫實你！唔好以為我行開你就偷到雞呀！',
    watchingBubbles: [
      '我就企喺度𥄫實你！',
      '雙手抱胸，睇你點樣偷雞。',
      '快手啲啦，我唔急，我得閒。',
    ],
    awayExcuses: [
      '聽老婆電話先…（行開咗）',
      '急尿去個廁所！（行開咗）',
      '出門口睇有冇抄牌！（行開咗）',
    ],
    fakeoutWarningBubbles: [
      '（咦！門口有人影閃返入嚟！）',
    ],
    fakeoutPeekBubbles: [
      '師傅，唔好幫我換貴偈油呀！',
      '順便問句，你冇亂拆嘢啩！',
    ],
    warningBubbles: [
      '（講完電話行返入嚟！）',
      '（就快到門口，快縮手！）',
    ],
    caughtLines: [
      '捉到你正！我特登行開都試得出你係賊！',
      '陰濕到呢！扮行開一秒都俾我捉到你偷拆！',
    ],
    handoverCaughtLines: [
      '我睇漏一眼都知你郁咗我個「{part}」！冇得走！',
    ],
    reviewerName: '林太（全職監工）',
    visual: {
      skin: '#EFC29A',
      hair: '#1C1917',
      shirt: '#991B1B',
      pants: '#1E293B',
      accent: '#EF4444',
      propType: 'cctv',
    },
  },
};

export const CUSTOMER_ORDER = ['uncle', 'enthusiast', 'rich_kid', 'cctv'];

export function getCustomerDef(id) {
  return CUSTOMERS[id] || CUSTOMERS.uncle;
}

export function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

export function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
