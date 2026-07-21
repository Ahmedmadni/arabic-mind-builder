const NEW_BEST_MESSAGES = [
  "رقم قياسي جديد! دماغك في أحسن حالاته 🎉",
  "أداء استثنائي — كسرت رقمك القياسي!",
  "ممتاز! وصلت لأعلى نتيجة ليك لحد دلوقتي.",
];

const GOOD_MESSAGES = [
  "أداء قوي! استمر على التمرين المنتظم.",
  "شغل حلو — كل محاولة بتقوّي التركيز أكتر.",
  "تقدّم واضح، جرّب تاني وشوف حدّك الجديد.",
];

export function getEncouragement(isNewBest: boolean): string {
  const pool = isNewBest ? NEW_BEST_MESSAGES : GOOD_MESSAGES;
  return pool[Math.floor(Math.random() * pool.length)];
}
