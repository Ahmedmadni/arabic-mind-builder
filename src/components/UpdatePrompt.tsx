import { CURRENT_BUILD_VERSION, isNewBuildAvailable } from "../lib/buildVersion";
import { useEffect, useState } from "react";

/**
 * Checks the static build fingerprint rather than a dynamically generated
 * HTML ETag, which might change on each SSR request without new frontend code.
 * Unavailable or invalid version responses never trigger an update banner.
 */
export function UpdatePrompt() {
  const [updateReady, setUpdateReady] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !CURRENT_BUILD_VERSION) return;
    // تجاهل بيئة المعاينة داخل Lovable
    const host = window.location.hostname;
    if (
      host.startsWith("id-preview--") ||
      host.startsWith("preview--") ||
      host === "localhost" ||
      host === "127.0.0.1"
    ) {
      return;
    }

    let cancelled = false;

    const check = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(`/brainy-build.json?_uv=${Date.now()}`, {
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        if (!res.ok) return;
        const payload: unknown = await res.json();
        if (!cancelled && isNewBuildAvailable(CURRENT_BUILD_VERSION, payload)) {
          setUpdateReady(true);
        }
      } catch {
        // Offline, transient server failures and non-JSON errors are not releases.
      }
    };

    // فحص أولي ثم كل 3 دقائق، وعند العودة للتبويب
    check();
    const interval = window.setInterval(check, 3 * 60 * 1000);
    const onFocus = () => check();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);

    // أيضًا: إذا وُجد SW جديد ينتظر التفعيل
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistrations().then((regs) => {
        regs.forEach((reg) => {
          reg.addEventListener("updatefound", () => {
            const sw = reg.installing;
            if (!sw) return;
            sw.addEventListener("statechange", () => {
              if (sw.state === "installed" && navigator.serviceWorker.controller) {
                setUpdateReady(true);
              }
            });
          });
        });
      });
    }

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, []);

  if (!updateReady) return null;

  const reload = async () => {
    try {
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.allSettled(keys.map((k) => caches.delete(k)));
      }
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.allSettled(regs.map((r) => r.unregister()));
      }
    } catch {
      /* ignore */
    }
    window.location.reload();
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 bottom-4 z-[100] mx-auto flex w-fit max-w-[92vw] items-center gap-3 rounded-2xl border border-white/10 bg-teal-900/90 px-4 py-3 text-sm text-paper shadow-2xl backdrop-blur-md"
    >
      <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-amber-300" />
      <span className="font-medium">في نسخة جديدة من التطبيق متاحة.</span>
      <button
        onClick={reload}
        className="rounded-xl bg-paper px-3 py-1.5 text-xs font-bold text-teal-900 transition-transform hover:scale-[1.03]"
      >
        تحديث الآن
      </button>
      <button
        onClick={() => setUpdateReady(false)}
        className="rounded-xl border border-white/20 px-2.5 py-1.5 text-xs text-paper/80 hover:bg-white/5"
        aria-label="إغلاق"
      >
        لاحقًا
      </button>
    </div>
  );
}
