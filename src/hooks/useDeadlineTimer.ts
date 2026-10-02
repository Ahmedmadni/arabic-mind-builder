import { useCallback, useEffect, useRef, useState } from "react";

const TICK_MS = 250;

/**
 * A wall-clock countdown that cannot be extended by background timer throttling.
 * When the page becomes visible again, the remaining time is recalculated from
 * the original deadline instead of the number of interval callbacks received.
 */
export function useDeadlineTimer(durationSeconds: number, onExpire: () => void) {
  const [timeLeft, setTimeLeft] = useState(durationSeconds);
  const deadlineRef = useRef<number | null>(null);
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
    deadlineRef.current = Date.now() + durationSeconds * 1000;
    setTimeLeft(durationSeconds);
    timeoutRef.current = setTimeout(sync, TICK_MS);
  }, [clearScheduledTick, durationSeconds, sync]);

  const stopTimer = useCallback(() => {
    deadlineRef.current = null;
    clearScheduledTick();
  }, [clearScheduledTick]);

  useEffect(() => {
    const handleVisibility = () => sync();
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pageshow", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pageshow", handleVisibility);
      clearScheduledTick();
    };
  }, [clearScheduledTick, sync]);

  return { timeLeft, startTimer, stopTimer };
}
