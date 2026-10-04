import { useEffect, useState } from "react";
import { syncProgress } from "../lib/cloudSync";
import { useSyncQueue, useSyncStatus } from "../store/useSyncQueue";
import { useStorageHealth } from "../lib/accountStorage";

export function ProgressSync() {
  const phase = useSyncStatus((s) => s.phase);
  const pending = useSyncQueue((s) => s.pending.length);
  const storageFailed = useStorageHealth((s) => s.failed);
  // True during SSR to avoid a hydration mismatch; checked against the device
  // immediately after mount and on connectivity events.
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const syncIfUsable = () => {
      if (document.hidden || !navigator.onLine) return;
      void syncProgress();
    };
    const onReconnect = () => {
      setOnline(true);
      syncIfUsable();
    };
    const onDisconnect = () => setOnline(false);
    const onVisible = () => {
      if (!document.hidden) syncIfUsable();
    };
    setOnline(navigator.onLine);
    syncIfUsable();
    window.addEventListener("online", onReconnect);
    window.addEventListener("offline", onDisconnect);
    window.addEventListener("focus", onVisible);
    window.addEventListener("pageshow", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(() => {
      if (
        !document.hidden && navigator.onLine &&
        (useSyncStatus.getState().phase === "error" || useSyncQueue.getState().pending.length > 0)
      ) syncIfUsable();
    }, 30000);
    return () => {
      window.removeEventListener("online", onReconnect);
      window.removeEventListener("offline", onDisconnect);
      window.removeEventListener("focus", onVisible);
      window.removeEventListener("pageshow", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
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
        {!online
          ? pending > 0
            ? `أنت غير متصل بالإنترنت. ${pending} جلسة في انتظار المزامنة عند عودة الاتصال.`
            : "أنت غير متصل بالإنترنت. سنحاول جلب تقدمك عند عودة الاتصال."
          : phase === "error"
            ? pending > 0
              ? "نتائجك محفوظة على هذا الجهاز. تعذّرت المزامنة وسنعيد المحاولة."
              : "تعذّر جلب آخر تقدمك. يمكنك المتابعة بالبيانات المحفوظة على هذا الجهاز."
            : phase === "syncing"
              ? `جارٍ مزامنة ${pending} جلسة…`
              : `${pending} جلسة في انتظار المزامنة.`}
      </span>
      {online && phase === "error" && (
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
