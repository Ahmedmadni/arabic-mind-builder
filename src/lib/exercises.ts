export type ExerciseId =
  | "digit-span"
  | "sequence"
  | "card-match"
  | "stroop"
  | "mental-math";

export type ScoreDirection = "higher" | "lower";

export interface ExerciseMeta {
  id: ExerciseId;
  title: string;
  category: string;
  description: string;
  scoreLabel: string;
  scoreUnit: string;
  scoreDirection: ScoreDirection;
  tip: string;
  icon: "digits" | "sequence" | "cards" | "stroop" | "math";
}

export const EXERCISES: ExerciseMeta[] = [
  {
    id: "digit-span",
    title: "ذاكرة الأرقام",
    category: "الذاكرة العاملة",
    description: "احفظ سلسلة الأرقام واستعدها بالترتيب قبل ما تختفي من دماغك.",
    scoreLabel: "أطول سلسلة",
    scoreUnit: "رقم",
    scoreDirection: "higher",
    tip: "الذاكرة العاملة هي المساحة اللي بيحتفظ فيها دماغك بالمعلومة لحظيًا عشان يستخدمها — تدريبها بانتظام بيقوّي التركيز في المهام اليومية.",
    icon: "digits",
  },
  {
    id: "sequence",
    title: "تسلسل الأنماط",
    category: "الذاكرة البصرية",
    description: "تابع تسلسل الألوان وكرّره بنفس الترتيب، وكل جولة بيزيد لون جديد.",
    scoreLabel: "أطول تسلسل",
    scoreUnit: "خطوة",
    scoreDirection: "higher",
    tip: "الذاكرة البصرية المكانية بتعتمد على الحُصين (Hippocampus) — تنشيطها بيساعد في تذكّر الأماكن والوجوه والمسارات.",
    icon: "sequence",
  },
  {
    id: "card-match",
    title: "مطابقة الذاكرة",
    category: "الذاكرة المكانية والتركيز",
    description: "اقلب بطاقتين في كل مرة ولاقي الأزواج المتطابقة بأقل عدد حركات.",
    scoreLabel: "عدد الحركات",
    scoreUnit: "حركة",
    scoreDirection: "lower",
    tip: "تذكّر موقع كل بطاقة يدرّب الذاكرة المكانية والانتباه المستمر في نفس الوقت — من أقوى التمارين لتقوية التركيز.",
    icon: "cards",
  },
  {
    id: "stroop",
    title: "اختبار ستروب",
    category: "الانتباه الانتقائي",
    description: "اختار لون الحبر مش اسم الكلمة — دماغك هيحاول يخدعك.",
    scoreLabel: "إجابات صحيحة",
    scoreUnit: "نقطة",
    scoreDirection: "higher",
    tip: "تأثير ستروب بيقيس قدرة دماغك على كبح الاستجابة التلقائية والتركيز على المهم — مهارة أساسية في اتخاذ القرار.",
    icon: "stroop",
  },
  {
    id: "mental-math",
    title: "الحساب الذهني",
    category: "سرعة المعالجة",
    description: "حل أكبر عدد من المسائل الحسابية بسرعة ودقة قبل ما ينفد الوقت.",
    scoreLabel: "مسائل صحيحة",
    scoreUnit: "مسألة",
    scoreDirection: "higher",
    tip: "سرعة المعالجة الذهنية هي المؤشر اللي بيحدد إزاي دماغك بيستقبل ويعالج المعلومات في وقت قصير — بتتحسّن بالتكرار المنتظم.",
    icon: "math",
  },
];

export function getExercise(id: string | undefined): ExerciseMeta | undefined {
  return EXERCISES.find((e) => e.id === id);
}
