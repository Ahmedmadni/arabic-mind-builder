import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useAchievements } from "../store/useAchievements";
import { getAchievement, type AchievementId } from "../lib/achievements";
import { play } from "../lib/neuralAudio";

export function AchievementToast() {
  const pending = useAchievements((s) => s.pendingToast);
  const shiftToast = useAchievements((s) => s.shiftToast);
  const [current, setCurrent] = useState<AchievementId | null>(null);

  useEffect(() => {
    if (current) return;
    if (pending.length === 0) return;
    const next = shiftToast();
    if (next) {
      setCurrent(next);
      play("correct");
      const t = setTimeout(() => setCurrent(null), 4200);
      return () => clearTimeout(t);
    }
  }, [pending, current, shiftToast]);

  const meta = current ? getAchievement(current) : undefined;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[70] flex justify-center px-4">
      <AnimatePresence mode="wait">
        {meta && (
          <motion.div
            key={meta.id}
            initial={{ opacity: 0, y: -30, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto flex max-w-sm items-center gap-3 rounded-2xl border border-teal-500/30 bg-gradient-to-br from-teal-900/95 to-slate-900/95 px-4 py-3 text-paper shadow-[0_20px_60px_-20px_rgba(51,239,255,0.7)] backdrop-blur-xl"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-teal-500/20 text-2xl ring-1 ring-teal-500/40">
              {meta.emoji}
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-teal-300">
                إنجاز جديد
              </p>
              <p className="font-display text-sm font-bold text-paper">{meta.title}</p>
              <p className="text-[11px] leading-relaxed text-paper/70">{meta.description}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
