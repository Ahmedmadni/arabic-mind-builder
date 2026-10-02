import { useEffect, useState } from "react";
import { todayKey } from "../lib/dailyChallenge";

/**
 * Observe local calendar rollovers even while a page remains open.
 * Also catches suspended mobile WebViews and browser tabs on resume.
 */
export function useLocalDay(): string {
  const [day, setDay] = useState(() => todayKey());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      if (timer !== undefined) clearTimeout(timer);
      const now = new Date();
      setDay(todayKey(now));
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = setTimeout(refresh, Math.max(1, nextMidnight.getTime() - now.getTime() + 30));
    };
    const onVisible = () => {
      if (!document.hidden) refresh();
    };
    refresh();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      if (timer !== undefined) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);

  return day;
}
