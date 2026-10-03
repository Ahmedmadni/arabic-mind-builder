import { useCallback, useEffect, useRef, useState } from "react";
import { Header } from "../../components/Header";
import { Button } from "../../components/Button";
import { ResultCard } from "../../components/ResultCard";
import { getExercise } from "../../lib/exercises";
import { play, unlockAudio } from "../../lib/neuralAudio";
import { useBestScores } from "../../store/useBestScores";
import { recordCompletion } from "../../lib/recordCompletion";
import { useDeadlineTimer } from "../../hooks/useDeadlineTimer";

const exercise = getExercise("word-recall")!;

const WORD_POOL = [
  "قلم",
  "شمس",
  "بحر",
  "جبل",
  "كتاب",
  "نجمة",
  "زهرة",
  "طائر",
  "سحابة",
  "مفتاح",
  "شجرة",
  "عصفور",
  "قمر",
  "نهر",
  "غابة",
  "مطر",
  "ثلج",
  "برق",
  "رمل",
  "مركب",
  "خيمة",
  "جسر",
  "فنجان",
  "مصباح",
  "ساعة",
  "مرآة",
  "خريطة",
  "بوصلة",
  "نافذة",
  "باب",
  "حصان",
  "غزال",
  "فراشة",
  "أسد",
  "دلفين",
  "نسر",
  "ذئب",
  "قطة",
  "أرنب",
  "ثعبان",
];
const LIST_SIZE = 8;
const MEMORIZE_SECONDS = 20;

type Phase = "idle" | "memorize" | "paused" | "recall" | "result";

function shuffle<T>(a: T[]): T[] {
  const arr = [...a];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function normalize(s: string): string {
  return s
    .trim()
    .replace(/[إأآا]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
}

export function WordRecallGame() {
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const recordedRef = useRef(false);
  const updatePhase = (next: Phase) => { phaseRef.current = next; setPhase(next); };
  const [words, setWords] = useState<string[]>([]);
  const [answer, setAnswer] = useState("");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState<number | undefined>(undefined);
  const [isNewBest, setIsNewBest] = useState(false);

  const submitScore = useBestScores((s) => s.submitScore);
  const getBest = useBestScores((s) => s.getBest);

  useEffect(() => setBest(getBest("word-recall")), [getBest]);
  const { timeLeft, startTimer, resumeTimer } = useDeadlineTimer(
    MEMORIZE_SECONDS,
    () => { if (phaseRef.current === "memorize") updatePhase("recall"); },
    { pauseWhenHidden: true },
  );

  useEffect(() => {
    const pauseMemorize = () => {
      if (phaseRef.current === "memorize") updatePhase("paused");
    };
    const onVisibility = () => {
      if (document.hidden) pauseMemorize();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", pauseMemorize);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", pauseMemorize);
    };
  }, []);

  const resume = useCallback(() => {
    if (phaseRef.current !== "paused" || document.hidden) return;
    updatePhase("memorize");
    resumeTimer();
  }, [resumeTimer]);

  const start = useCallback(() => {
    if (document.hidden) return;
    recordedRef.current = false;
    const chosen = shuffle(WORD_POOL).slice(0, LIST_SIZE);
    setWords(chosen);
    setAnswer("");
    setScore(0);
    setIsNewBest(false);
    updatePhase("memorize");
    startTimer();
  }, [startTimer]);

  const submit = useCallback(() => {
    if (phaseRef.current !== "recall" || recordedRef.current) return;
    recordedRef.current = true;
    const written = new Set(
      answer
        .split(/[\s,،\n]+/)
        .map(normalize)
        .filter(Boolean),
    );
    const normalizedWords = words.map(normalize);
    const correct = normalizedWords.filter((w) => written.has(w)).length;
    setScore(correct);
    const newBest = submitScore("word-recall", correct, "higher");
    setIsNewBest(newBest);
    recordCompletion("word-recall", correct, { isNewBest: newBest });
    updatePhase("result");
  }, [answer, words, submitScore]);

  return (
    <div className="min-h-dvh bg-paper">
      <Header backTo="/" title={exercise.title} />

      <main className="page-x page-bottom-safe mx-auto flex max-w-md flex-col gap-6 pt-8">
        {phase === "idle" && (
          <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <p className="text-sm leading-relaxed text-ink-soft">
              هتشوف {LIST_SIZE} كلمات لمدة {MEMORIZE_SECONDS} ثانية. حاول تحفظها، وبعدين اكتب اللي
              فاكرها في أي ترتيب.
            </p>
            <Button
              onClick={() => {
                unlockAudio();
                play("start");
                start();
              }}
            >
              ابدأ التمرين
            </Button>
          </div>
        )}

        {phase === "memorize" && (
          <div className="flex flex-col gap-4">
            <p className="text-center font-numeric text-lg font-bold text-teal-900" dir="ltr">
              {timeLeft}s
            </p>
            <div className="grid grid-cols-2 gap-3 rounded-3xl bg-paper-raised p-5 shadow-card">
              {words.map((w) => (
                <div
                  key={w}
                  className="rounded-2xl bg-teal-50 py-3 text-center font-display text-lg font-bold text-teal-900"
                >
                  {w}
                </div>
              ))}
            </div>
          </div>
        )}

        {phase === "paused" && (
          <section className="flex flex-col items-center gap-4 rounded-3xl bg-paper-raised p-7 text-center shadow-card">
            <p className="text-sm leading-7 text-ink-soft">
              وقفنا عداد حفظ الكلمات أثناء خروجك من التطبيق. القائمة ما اتغيرتش،
              والمتبقي {timeLeft} ثانية من وقت الحفظ.
            </p>
            <Button onClick={resume}>متابعة الحفظ</Button>
          </section>
        )}

        {phase === "recall" && (
          <div className="flex flex-col gap-4 rounded-3xl bg-paper-raised p-5 shadow-card">
            <p className="text-sm font-semibold text-teal-900">
              اكتب كل الكلمات اللي فاكرها (افصل بينها بفاصلة أو سطر جديد)
            </p>
            <textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              className="min-h-40 w-full resize-none rounded-2xl border border-teal-900/15 bg-paper p-4 text-base leading-relaxed text-teal-900 focus:outline-none"
              placeholder="اكتب هنا..."
              autoFocus
            />
            <Button onClick={submit}>تأكيد الإجابة</Button>
          </div>
        )}

        {phase === "result" && (
          <>
            <ResultCard
              exercise={exercise}
              score={score}
              best={best}
              isNewBest={isNewBest}
              onRetry={start}
            />
            <div className="rounded-2xl bg-teal-50 p-4">
              <p className="text-xs font-bold text-teal-800">القائمة الأصلية</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{words.join("، ")}</p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
