export type ExerciseId =
  | "digit-span"
  | "sequence"
  | "card-match"
  | "stroop"
  | "mental-math"
  | "reaction-time"
  | "word-recall"
  | "n-back"
  | "schulte"
  | "odd-one-out"
  | "go-no-go"
  | "mental-rotation"
  | "anagram";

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
  icon:
    | "digits"
    | "sequence"
    | "cards"
    | "stroop"
    | "math"
    | "reaction"
    | "words"
    | "nback"
    | "schulte"
    | "odd"
    | "gonogo"
    | "rotation"
    | "anagram";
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
  {
    id: "reaction-time",
    title: "زمن رد الفعل",
    category: "سرعة الاستجابة",
    description: "استنى تغيّر لون الدائرة واضغط بأسرع وقت ممكن — 5 جولات ومتوسط الزمن.",
    scoreLabel: "متوسط الزمن",
    scoreUnit: "ملّي ثانية",
    scoreDirection: "lower",
    tip: "سرعة رد الفعل مؤشر مباشر على كفاءة الاتصال بين الحواس والقشرة الحركية — بتتحسّن مع النوم الكافي والتدريب المنتظم.",
    icon: "reaction",
  },
  {
    id: "word-recall",
    title: "استرجاع الكلمات",
    category: "الذاكرة اللفظية",
    description: "احفظ قائمة الكلمات في 20 ثانية، وبعدين اكتب كل اللي فاكرها.",
    scoreLabel: "كلمات مسترجعة",
    scoreUnit: "كلمة",
    scoreDirection: "higher",
    tip: "الذاكرة اللفظية بتعتمد على الفص الصدغي الأيسر — تدريبها بيقوّي مهارات التعلّم والتذكّر اللغوي.",
    icon: "words",
  },
  {
    id: "n-back",
    title: "N-Back",
    category: "الذاكرة العاملة العميقة",
    description: "شوف الحروف واحد بواحد، واضغط «مطابق» لو الحرف الحالي زي اللي قبله.",
    scoreLabel: "إجابات صحيحة",
    scoreUnit: "نقطة",
    scoreDirection: "higher",
    tip: "تمرين N-Back من أكتر التمارين اللي أثبتت الدراسات إنها بتقوّي الذاكرة العاملة والذكاء السائل (Fluid intelligence).",
    icon: "nback",
  },
  {
    id: "schulte",
    title: "جدول شولته",
    category: "الرؤية المحيطية والتركيز",
    description: "اضغط الأرقام من 1 لـ 25 بالترتيب بأسرع وقت ممكن.",
    scoreLabel: "الزمن الكلي",
    scoreUnit: "ثانية",
    scoreDirection: "lower",
    tip: "جدول شولته بيوسّع مجال الرؤية المحيطية وبيدرّب العين على التقاط أكتر من نقطة في نفس اللحظة — أداة مشهورة في تدريبات القراءة السريعة.",
    icon: "schulte",
  },
  {
    id: "odd-one-out",
    title: "المختلف",
    category: "الانتباه البصري",
    description: "من بين الرموز، لاقي الرمز المختلف واضغط عليه — كل ثانية بتفرق.",
    scoreLabel: "إجابات صحيحة",
    scoreUnit: "نقطة",
    scoreDirection: "higher",
    tip: "المسح البصري السريع بيدرّب القشرة الجدارية على تصفية المشتّتات والتقاط الفروق الدقيقة — مهارة مهمة في القراءة والقيادة.",
    icon: "odd",
  },
  {
    id: "go-no-go",
    title: "أخضر أم أحمر",
    category: "كبح الاستجابة",
    description: "اضغط لو الدائرة خضراء، وامتنع لو حمراء — تحكّم في اندفاعك.",
    scoreLabel: "نقاط",
    scoreUnit: "نقطة",
    scoreDirection: "higher",
    tip: "مهارة كبح الاستجابة (Response Inhibition) بتعتمد على القشرة الجبهية — تدريبها بيقوّي ضبط النفس ومقاومة التصرّفات الاندفاعية.",
    icon: "gonogo",
  },
  {
    id: "mental-rotation",
    title: "الدوران الذهني",
    category: "الذكاء المكاني",
    description: "شكلين — قرّر لو هما نفس الشكل مدوَّر ولا انعكاس مرآة.",
    scoreLabel: "إجابات صحيحة",
    scoreUnit: "نقطة",
    scoreDirection: "higher",
    tip: "التدوير الذهني بيدرّب القشرة الجدارية على معالجة العلاقات المكانية — أساسي في الهندسة، الملاحة، والفهم البصري.",
    icon: "rotation",
  },
  {
    id: "anagram",
    title: "كلمات مبعثرة",
    category: "المرونة اللغوية",
    description: "رتّب الحروف ذهنيًا واختار الكلمة الصحيحة قبل ما ينفد الوقت.",
    scoreLabel: "إجابات صحيحة",
    scoreUnit: "نقطة",
    scoreDirection: "higher",
    tip: "إعادة ترتيب الحروف بتنشّط منطقة بروكا ومناطق اللغة — بتقوّي المرونة الذهنية ومهارة الاستدعاء اللفظي.",
    icon: "anagram",
  },
];

export function getExercise(id: string | undefined): ExerciseMeta | undefined {
  return EXERCISES.find((e) => e.id === id);
}
