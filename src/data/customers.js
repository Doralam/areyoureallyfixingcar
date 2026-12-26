// 4 Customer AI archetypes with authentic HK Cantonese lines and stealth timings

export const CUSTOMERS = {
  uncle: {
    id: 'uncle',
    name: '佛系阿叔',
    tier: 1,
    badge: 'Lv.1 佛系',
    shiftSeconds: 45,
    startsWatching: false,
    distractedRange: [5.5, 9.2],
    warningSec: 1.25,
    watchingRange: [1.8, 2.5],
    obviousSpotChance: 0,
    idleBubbles: [
      '今日第六場邊隻冷門好呢…',
      '師傅你慢慢整，我覆個孫先。',
      '唉，又加煙價，睇下波經先。',
    ],
    warningBubbles: [
      '咦？師傅整緊乜呀？',
      '（放低份馬經準備擰頭！）',
    ],
    watchingBubbles: [
      '冇事呀？你繼續抹車啦。',
      '好唔好飲啖茶呀師傅？',
    ],
    caughtLines: [
      '喂後生仔！你攞住個鉗拆我乜嘢呀？',
      '阿叔雖然老花，但未盲㗎！你偷緊我零件！',
    ],
    reviewerName: '陳伯（老街坊）',
    visual: {
      shirt: '#475569',
      accent: '#F59E0B',
      prop: 'paper',
      hair: '#CBD5E1',
    },
  },
  enthusiast: {
    id: 'enthusiast',
    name: '醒目車迷',
    tier: 2,
    badge: 'Lv.2 車迷',
    shiftSeconds: 40,
    startsWatching: false,
    distractedRange: [3.2, 5.8],
    warningSec: 1.0,
    watchingRange: [2.0, 2.9],
    obviousSpotChance: 0.85,
    idleBubbles: [
      '師傅，呢架我落重本改㗎…',
      '上討論區睇吓呢個鈴價先。',
      '影張相打卡放上 IG 先。',
    ],
    warningBubbles: [
      '等陣，我睇吓個車頭先！',
      '（收起電話準備望過嚟！）',
    ],
    watchingBubbles: [
      '小心唔好刮花我個原裝位！',
      '睇清楚啲，你冇亂拆我嘢啩？',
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
      shirt: '#0284C7',
      accent: '#38BDF8',
      prop: 'cap',
      hair: '#0F172A',
    },
  },
  rich_kid: {
    id: 'rich_kid',
    name: '奄尖富二代',
    tier: 3,
    badge: 'Lv.3 富二代',
    shiftSeconds: 35,
    startsWatching: false,
    distractedRange: [2.1, 3.6],
    warningSec: 0.85,
    watchingRange: [2.2, 3.1],
    obviousSpotChance: 0.25,
    idleBubbles: [
      'Bro 我趕時間去中環食飯。',
      '又係銀行啲人打嚟，煩死。',
      '整完記住幫我抹返立立令。',
    ],
    warningBubbles: [
      'Hey！你做緊咩咁響呀？',
      '（好神經質準備擰返轉頭！）',
    ],
    watchingBubbles: [
      '唔好整爛喎，賠到你破產。',
      '我睇實㗎，快手少少啦。',
    ],
    caughtLines: [
      'What？！你拆緊我部車？！Call 我律師同你傾！',
      '好大膽！竟然敢當住我面郁手！報警呀！',
    ],
    handoverCaughtLines: [
      'Excuse me？我架車點解少咗個「{part}」㗎？',
    ],
    reviewerName: 'Ken少（中環）',
    visual: {
      shirt: '#7C2D12',
      accent: '#FACC15',
      prop: 'shades',
      hair: '#1E293B',
    },
  },
  cctv: {
    id: 'cctv',
    name: '人肉 CCTV',
    tier: 4,
    badge: 'Lv.4 CCTV',
    shiftSeconds: 32,
    startsWatching: true, // Reverse stealth! Starts watching with arms crossed
    watchingRange: [3.0, 5.2],
    awayRange: [2.5, 4.5],
    warningSec: 0.85,
    fakeoutChance: 0.48,
    fakeoutDelayRange: [0.9, 1.35],
    fakeoutWarningSec: 0.55,
    fakeoutPeekSec: 1.5,
    obviousSpotChance: 0.3,
    watchingBubbles: [
      '我就企喺度𥄫實你！',
      '雙手抱胸，睇你點樣偷雞。',
      '快手啲啦，我唔急，我得閒。',
    ],
    awayExcuses: [
      '聽老婆電話先…（行開咗）',
      '急屎去個廁所！（行開咗）',
      '出門口睇有冇抄牌！（行開咗）',
    ],
    fakeoutWarningBubbles: [
      '（咦？！有人影閃返入嚟！）',
    ],
    fakeoutPeekBubbles: [
      '師傅，唔好幫我換貴偈油呀！',
      '順便問句，你冇亂拆嘢啩！',
    ],
    warningBubbles: [
      '（講完電話行返入嚟！）',
      '（就快到門口，準備𥄫實！）',
    ],
    caughtLines: [
      '捉到你正！我特登行開都試得出你係賊！',
      '陰濕到呢！扮行開一秒都俾我捉到你偷拆！',
    ],
    handoverCaughtLines: [
      '我睇漏一眼都知你郁咗我個「{part}」！今鋪冇得走！',
    ],
    reviewerName: '林太（全職監工）',
    visual: {
      shirt: '#991B1B',
      accent: '#EF4444',
      prop: 'cctv',
      hair: '#0F172A',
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
