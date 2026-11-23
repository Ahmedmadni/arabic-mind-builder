import { useEffect, useState, type ReactNode } from "react";

const MIN_SPLASH_MS = 1100;
const EXIT_MS = 380;

/**
 * Keep the first frame in the server HTML and Android WebView consistent.
 * The splash is indeterminate: it waits for real auth/account hydration
 * instead of showing an invented completion percentage.
 */
export function StartupSplashGate({
  ready,
  children,
}: {
  ready: boolean;
  children: ReactNode;
}) {
  const [minimumElapsed, setMinimumElapsed] = useState(false);
  const [phase, setPhase] = useState<"visible" | "leaving" | "done">("visible");

  useEffect(() => {
    const id = window.setTimeout(() => setMinimumElapsed(true), MIN_SPLASH_MS);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (ready && minimumElapsed && phase === "visible") setPhase("leaving");
  }, [ready, minimumElapsed, phase]);

  useEffect(() => {
    if (phase !== "leaving") return;
    const id = window.setTimeout(() => setPhase("done"), EXIT_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  if (phase === "done") return <>{children}</>;
  return <BrainySplashScreen leaving={phase === "leaving"} />;
}

export function BrainySplashScreen({ leaving = false }: { leaving?: boolean }) {
  return (
    <section
      className={`brainy-splash${leaving ? " brainy-splash--leaving" : ""}`}
      role="status"
      aria-live="polite"
      aria-label="جاري تجهيز تجربة تدريبك الذهني"
      dir="rtl"
    >
      <div className="brainy-splash__grid" aria-hidden="true" />
      <div className="brainy-splash__aurora brainy-splash__aurora--top" aria-hidden="true" />
      <div className="brainy-splash__aurora brainy-splash__aurora--bottom" aria-hidden="true" />

      <svg className="brainy-splash__neurons" viewBox="0 0 380 640" fill="none" aria-hidden="true">
        <path d="M-24 160 75 116 146 165 226 116 382 160M-16 475 80 434 165 478 258 434 398 480" />
        <path d="M38 122 78 214 32 289M334 118 296 211 348 288M32 376 90 421 66 540M347 377 292 436 326 530" />
        <g>
          <circle cx="75" cy="116" r="4" /><circle cx="146" cy="165" r="3" />
          <circle cx="226" cy="116" r="3" /><circle cx="80" cy="434" r="4" />
          <circle cx="258" cy="434" r="4" /><circle cx="296" cy="211" r="3" />
        </g>
      </svg>

      <div className="brainy-splash__content">
        <div className="brainy-splash__emblem" aria-hidden="true">
          <span className="brainy-splash__halo" />
          <span className="brainy-splash__orbit brainy-splash__orbit--one" />
          <span className="brainy-splash__orbit brainy-splash__orbit--two" />
          <span className="brainy-splash__logo-shell">
            <img src="/brainy-brand.svg" alt="" width="256" height="256" className="brainy-splash__logo" />
          </span>
          <span className="brainy-splash__spark brainy-splash__spark--one" />
          <span className="brainy-splash__spark brainy-splash__spark--two" />
        </div>

        <div className="brainy-splash__brand">
          <span className="brainy-splash__eyebrow">BRAINY · NEURAL TRAINING</span>
          <h1 className="brainy-splash__title">بريني</h1>
          <p className="brainy-splash__subtitle">تدريب عقلي تفاعلي</p>
        </div>

        <div className="brainy-splash__loader">
          <div
            className="brainy-splash__track"
            role="progressbar"
            aria-label="تهيئة التطبيق"
            aria-valuetext="جاري تجهيز تجربة تدريبك الذهني"
          >
            <span className="brainy-splash__track-fill" />
          </div>
          <p className="brainy-splash__loading-text">جاري تجهيز تجربة تدريبك الذهني...</p>
          <span className="brainy-splash__loading-dots" aria-hidden="true"><i /><i /><i /></span>
        </div>

        <p className="brainy-splash__pill">استعد لتمرين تركيزك وذاكرتك</p>
      </div>
    </section>
  );
}
