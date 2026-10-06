import { useDifficulty, type Difficulty } from "../store/useDifficulty";
import { play, unlockAudio } from "../lib/neuralAudio";
import { EXERCISES } from "../lib/exercises";
import { difficultyControlledCount } from "../lib/exerciseLibrary";

const OPTIONS: { id: Difficulty; label: string; hint: string }[] = [
  { id: "easy", label: "سهل", hint: "بداية أخف" },
  { id: "medium", label: "متوسط", hint: "الافتراضي" },
  { id: "hard", label: "صعب", hint: "تحدّي أعلى" },
];

export function DifficultyPicker() {
  const difficulty = useDifficulty((s) => s.difficulty);
  const setDifficulty = useDifficulty((s) => s.setDifficulty);
  const controlled = difficultyControlledCount();

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-2">
      <span className="text-[11px] font-semibold tracking-widest text-ink-soft">مستوى الصعوبة</span>
      <div
        role="radiogroup"
        aria-label="مستوى الصعوبة"
        className="grid w-full grid-cols-3 rounded-2xl border border-white/10 bg-white/[0.04] p-1 backdrop-blur-md"
      >
        {OPTIONS.map((opt) => {
          const active = opt.id === difficulty;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => {
                unlockAudio();
                play("tap");
                setDifficulty(opt.id);
              }}
              className={`relative min-h-12 rounded-xl px-2 py-2 text-center font-bold transition-all ${
                active
                  ? "bg-gradient-to-br from-teal-900 to-teal-500 text-paper shadow-[0_6px_20px_-8px_rgba(80,220,200,0.6)]"
                  : "text-teal-900 hover:bg-white/[0.05]"
              }`}
            >
              <span className="block text-sm">{opt.label}</span>
              <span className="mt-0.5 block text-[10px] font-normal opacity-70">{opt.hint}</span>
            </button>
          );
        })}
      </div>
      <p className="max-w-sm text-center text-[10px] leading-5 text-ink-soft/75">
        يؤثر الاختيار على {controlled} من {EXERCISES.length} تمرينًا؛ باقي التمارين لها قواعد صعوبة ثابتة.
      </p>
    </div>
  );
}
