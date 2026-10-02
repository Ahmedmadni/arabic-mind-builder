import { useEffect } from "react";
import { syncProgress } from "../lib/cloudSync";
import { useSyncQueue, useSyncStatus } from "../store/useSyncQueue";
import { useStorageHealth } from "../lib/accountStorage";

export function ProgressSync() {
  const phase = useSyncStatus((s) => s.phase);
  const pending = useSyncQueue((s) => s.pending.length);
  const storageFailed = useStorageHealth((s) => s.failed);

  useEffect(() => {
    const sync = () => {
      void syncProgress();
    };
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("focus", sync);
    const timer = window.setInterval(() => {
      if (
        navigator.onLine &&
        (useSyncStatus.getState().phase === "error" || useSyncQueue.getState().pending.length)
      )
        sync();
    }, 30000);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("focus", sync);
      window.clearInterval(timer);
    };
  }, []);

  if (storageFailed)
    return (
      <div role="status" className="page-x mx-auto max-w-4xl py-3 text-sm text-amber-500">
        تعذّر الحفظ على هذا الجهاز. أبقِ الصفحة مفتوحة حتى تكتمل المزامنة.
        {phase === "error" && (
          <button type="button" className="ms-3 underline" onClick={() => void syncProgress()}>
            إعادة المحاولة
          </button>
        )}
      </div>
    );
  if (phase !== "error" && pending === 0) return null;
  return (
    <div
      role="status"
      className="page-x mx-auto flex max-w-4xl flex-wrap items-center gap-3 py-3 text-xs text-ink-soft"
    >
      <span>
        {phase === "error"
          ? pending > 0
            ? "نتائجك محفوظة على هذا الجهاز. تعذّرت المزامنة وسنعيد المحاولة."
            : "تعذّر جلب آخر تقدمك. يمكنك المتابعة بالبيانات المحفوظة على هذا الجهاز."
          : `جارٍ مزامنة ${pending} جلسة…`}
      </span>
      {phase === "error" && (
        <button
          type="button"
          className="rounded-lg border border-teal-500/30 px-3 py-2 text-teal-800"
          onClick={() => void syncProgress()}
        >
          إعادة المحاولة
        </button>
      )}
    </div>
  );
}
