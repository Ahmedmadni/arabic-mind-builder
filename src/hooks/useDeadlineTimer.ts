import { useCallback, useEffect, useRef, useState } from "react";

const TICK_MS = 250;

/**
 * A wall-clock countdown that cannot be extended by background timer throttling.
 * When the page becomes visible again, the remaining time is recalculated from
 * the original deadline instead of the number of interval callbacks received.
 */
export function useDeadlineTimer(
  durationSeconds: number,
  onExpire: () => void,
  { pauseWhenHidden = false }: { pauseWhenHidden?: boolean } = {},
) {
  const [timeLeft, setTimeLeft] = useState(durationSeconds);
  const deadlineRef = useRef<number | null>(null);
  const remainingOnPauseRef = useRef<number | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  const clearScheduledTick = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = null;
  }, []);

  const sync = useCallback(() => {
    clearScheduledTick();
    const deadline = deadlineRef.current;
    if (deadline === null) return;

    const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    setTimeLeft(remaining);
    if (remaining === 0) {
      deadlineRef.current = null;
      onExpireRef.current();
      return;
    }
    timeoutRef.current = setTimeout(sync, TICK_MS);
  }, [clearScheduledTick]);

  const startTimer = useCallback(() => {
    clearScheduledTick();
    remainingOnPauseRef.current = null;
    deadlineRef.current = Date.now() + durationSeconds * 1000;
    setTimeLeft(durationSeconds);
    timeoutRef.current = setTimeout(sync, TICK_MS);
  }, [clearScheduledTick, durationSeconds, sync]);

  const stopTimer = useCallback(() => {
    deadlineRef.current = null;
    remainingOnPauseRef.current = null;
    clearScheduledTick();
  }, [clearScheduledTick]);

  /** Opt-in for memory presentation only. Other timed games retain
   * wall-clock deadlines and cannot gain time by hiding a tab. */
  const pauseTimer = useCallback(() => {
    if (deadlineRef.current === null) return;
    const remaining = Math.max(0, deadlineRef.current - Date.now());
    deadlineRef.current = null;
    remainingOnPauseRef.current = remaining;
    clearScheduledTick();
    setTimeLeft(Math.ceil(remaining / 1000));
  }, [clearScheduledTick]);

  const resumeTimer = useCallback(() => {
    const remaining = remainingOnPauseRef.current;
    if (remaining === null) return;
    remainingOnPauseRef.current = null;
    deadlineRef.current = Date.now() + remaining;
    sync();
  }, [sync]);

  useEffect(() => {
    const handleVisibility = () => {
      if (pauseWhenHidden && document.hidden) pauseTimer();
      else sync();
    };
    // Android WebView may fire pagehide before document.hidden is updated.
    const onPageHide = () => {
      if (pauseWhenHidden) pauseTimer();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pageshow", handleVisibility);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pageshow", handleVisibility);
      window.removeEventListener("pagehide", onPageHide);
      clearScheduledTick();
    };
  }, [clearScheduledTick, sync, pauseTimer, pauseWhenHidden]);

  return { timeLeft, startTimer, stopTimer, pauseTimer, resumeTimer };
}
