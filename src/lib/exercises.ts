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
  | "anagram"
  | "spatial-span"
  | "trail-switch"
  | "pattern-recall"
  | "symbol-code"
  | "rule-switch"
  | "rapid-count"
  | "reverse-span"
  | "object-tracking"
  | "planning-tower"
  | "rule-discovery";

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
    | "anagram"
    | "spatial"
    | "trail"
    | "pattern"
    | "symbol"
    | "rules"
    | "count"
    | "reverse"
    | "tracking"
    | "tower"
    | "logic";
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
    tip: "الذاكرة العاملة هي المساحة اللي بيحتفظ فيها دماغك بالمعلومة لحظيًا عشان يستخدمها — التمرين ده بيختبر قدرتك على الاحتفاظ بالمعلومات لوقت قصير واسترجاعها داخل المهمة.",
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
    tip: "كل جولة بتحتاج تتبّع ترتيب بصري وتذكّره؛ قارن طول التسلسل اللي وصلت له بمحاولاتك السابقة.",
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
    tip: "اللعبة بتجمع بين تذكّر مواقع البطاقات والانتباه أثناء البحث عن الأزواج. حاول تقلّل عدد الحركات تدريجيًا.",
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
    tip: "تأثير ستروب بيكشف تعارضًا بين قراءة الكلمة وتحديد لونها؛ حاول تحافظ على الدقة مع ضغط الوقت.",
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
    tip: "راقب عدد المسائل الصحيحة في الوقت المحدد؛ السرعة مهمة، لكن الدقة جزء أساسي من أدائك.",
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
    tip: "زمن الاستجابة بيتأثر بعوامل زي الانتباه والتعب والجهاز المستخدم؛ قارن نتائجك تحت ظروف متشابهة.",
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
    tip: "تجميع الكلمات في مجموعات مترابطة ممكن يساعدك تفتكرها أثناء الجولة؛ جرّب أساليب تذكّر مختلفة.",
    icon: "words",
  },
  {
    id: "n-back",
    title: "N-Back",
    category: "الذاكرة العاملة والتحديث",
    description: "شوف الحروف واحدًا واحدًا واضغط «مطابق» لما يطابق الحرف اللي ظهر قبل N خطوات؛ N يتغير حسب الصعوبة.",
    scoreLabel: "إجابات صحيحة",
    scoreUnit: "نقطة",
    scoreDirection: "higher",
    tip: "في N-Back بتقارن العنصر الحالي بعنصر ظهر قبل عدد محدد من الخطوات. الصعوبة الأعلى تزيد N، والتحسن في اللعبة لا يساوي وحده زيادة في الذكاء العام.",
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
    tip: "جدول شولته بيختبر سرعة العثور على الأرقام بالترتيب؛ الزمن الأقل يعني أداء أسرع في المهمة دي.",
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
    tip: "دور على فروق بسيطة بين رموز متشابهة؛ قارن إجاباتك الصحيحة عبر الجولات بدل الاعتماد على جولة واحدة.",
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
    tip: "مهمة Go/No-Go بتختبر قدرتك على الضغط في الوقت المناسب والامتناع عند ظهور الإشارة المانعة.",
    icon: "gonogo",
  },
  {
    id: "mental-rotation",
    title: "الدوران الذهني",
    category: "الإدراك المكاني",
    description: "شكلين — قرّر لو هما نفس الشكل مدوَّر ولا انعكاس مرآة.",
    scoreLabel: "إجابات صحيحة",
    scoreUnit: "نقطة",
    scoreDirection: "higher",
    tip: "في التدوير الذهني بتحاول تتخيّل الشكل من زاوية مختلفة؛ راقب الدقة قبل ما تزوّد السرعة.",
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
    tip: "جرّب تبحث عن مقاطع مألوفة داخل الحروف المبعثرة، وبعدها اختار الكلمة اللي تطابقها.",
    icon: "anagram",
  },
  {
    id: "spatial-span",
    title: "ذاكرة المواقع",
    category: "الذاكرة البصرية المكانية",
    description: "راقب 9 مواقع تضيء واحدًا بعد الآخر، ثم اضغطها بالترتيب. يطول المسار مع كل نجاح.",
    scoreLabel: "أطول تسلسل",
    scoreUnit: "موقع",
    scoreDirection: "higher",
    tip: "مستوحى من مهمة Corsi لتكرار تسلسل مكاني. الدرجة تعبّر عن أطول تسلسل نجحت في تذكّره داخل اللعبة.",
    icon: "spatial",
  },
  {
    id: "trail-switch",
    title: "تبديل المسارات",
    category: "المرونة والانتباه",
    description: "انتقل بين الأرقام والحروف: ١، أ، ٢، ب… حتى النهاية بأقل وقت وأخطاء.",
    scoreLabel: "الوقت مع الأخطاء",
    scoreUnit: "ثانية",
    scoreDirection: "lower",
    tip: "مستوحى من مهام تبديل القواعد مثل Trail Making. قارن وقت إكمال المسار وعدد أخطائك بمحاولاتك السابقة.",
    icon: "trail",
  },
  {
    id: "pattern-recall",
    title: "ذاكرة النمط",
    category: "الذاكرة البصرية",
    description: "احفظ مواقع المربعات المضيئة ثم أعد اختيارها بعد اختفائها، والنمط يكبر مع كل نجاح.",
    scoreLabel: "أكبر نمط",
    scoreUnit: "خانة",
    scoreDirection: "higher",
    tip: "يعتمد التمرين على تذكّر توزيع بصري لحظي بدل ترتيب زمني. ركّز على شكل المجموعة ككل بدل حفظ كل خانة منفردة.",
    icon: "pattern",
  },
  {
    id: "symbol-code",
    title: "شفرة الرموز",
    category: "سرعة المعالجة والانتباه",
    description: "طابق كل رمز بالرقم المرتبط به من جدول الشفرة بأكبر سرعة ودقة.",
    scoreLabel: "إجابات صحيحة",
    scoreUnit: "نقطة",
    scoreDirection: "higher",
    tip: "التمرين يجمع بين البحث البصري والربط بين رمز ورقم تحت ضغط الوقت. حافظ على الدقة قبل محاولة زيادة السرعة.",
    icon: "symbol",
  },
  {
    id: "rule-switch",
    title: "تبديل القاعدة",
    category: "المرونة والانتباه",
    description: "اتبع القاعدة الحالية: مرة حسب اللون ومرة حسب الشكل، وتكيّف بسرعة مع كل تبديل.",
    scoreLabel: "إجابات صحيحة",
    scoreUnit: "نقطة",
    scoreDirection: "higher",
    tip: "التحدي هنا ليس في معرفة اللون أو الشكل، بل في تبديل قاعدة الاستجابة بدون الاستمرار تلقائيًا على القاعدة السابقة.",
    icon: "rules",
  },
  {
    id: "rapid-count",
    title: "العد السريع",
    category: "سرعة المعالجة والإدراك العددي",
    description: "شاهد مجموعة نقاط لوقت قصير ثم اختر عددها الصحيح قبل الانتقال للجولة التالية.",
    scoreLabel: "إجابات صحيحة",
    scoreUnit: "نقطة",
    scoreDirection: "higher",
    tip: "حاول تقدير المجموعة بصريًا بدل عد كل نقطة واحدةً واحدة، خصوصًا عندما يكون وقت العرض قصيرًا.",
    icon: "count",
  },
  {
    id: "reverse-span",
    title: "الذاكرة العكسية",
    category: "الذاكرة العاملة",
    description: "احفظ سلسلة الأرقام ثم أدخلها بالعكس. كل نجاح يضيف رقمًا جديدًا إلى السلسلة.",
    scoreLabel: "أطول سلسلة عكسية",
    scoreUnit: "رقم",
    scoreDirection: "higher",
    tip: "التمرين يضيف خطوة معالجة إلى الحفظ: لا يكفي تذكر الأرقام، بل تحتاج إعادة ترتيبها ذهنيًا قبل الاستجابة.",
    icon: "reverse",
  },
  {
    id: "object-tracking",
    title: "تتبّع الكرات",
    category: "الانتباه البصري المستمر",
    description: "تذكّر كرتين مضيئتين وتابعهما بين ست كرات تتحرك على اللوحة، ثم حدد موضعيهما بعد توقف الحركة.",
    scoreLabel: "أهداف صحيحة",
    scoreUnit: "نقطة",
    scoreDirection: "higher",
    tip: "التمرين يختبر تتبع أهداف بصرية تتحرك بين مشتتات متشابهة. حاول إبقاء انتباهك على الكرتين بدل الاعتماد على شكل ثابت.",
    icon: "tracking",
  },
  {
    id: "planning-tower",
    title: "برج التخطيط",
    category: "التخطيط وحل المشكلات",
    description: "انقل الأقراص إلى العمود الأخير مع الالتزام بقاعدة عدم وضع قرص أكبر فوق قرص أصغر، وبأقل عدد حركات.",
    scoreLabel: "عدد الحركات",
    scoreUnit: "حركة",
    scoreDirection: "lower",
    tip: "حاول تخطط لعدة خطوات قبل كل حركة. النتيجة تقيس كفاءة حلك لهذا اللغز فقط، وليست مقياسًا عامًا للقدرات.",
    icon: "tower",
  },
  {
    id: "rule-discovery",
    title: "اكتشف القاعدة",
    category: "الاستدلال المنطقي",
    description: "اكتشف القاعدة التي تربط تسلسل الأرقام واختر العنصر التالي من بين أربع إجابات.",
    scoreLabel: "إجابات صحيحة",
    scoreUnit: "نقطة",
    scoreDirection: "higher",
    tip: "ابحث أولًا عن الفرق بين كل رقم واللي بعده، ثم جرّب المضاعفة أو نمطًا متبادلًا. النتيجة تعكس أداءك في هذا النوع من الألغاز فقط.",
    icon: "logic",
  },
];

export function getExercise(id: string | undefined): ExerciseMeta | undefined {
  return EXERCISES.find((e) => e.id === id);
}
