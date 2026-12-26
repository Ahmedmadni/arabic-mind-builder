import { useEffect, useState } from "react";

const DEV_URL = "https://ahmedelmadni.com";

const SALAWAT = [
  "اللهم صلِّ وسلِّم وبارك على نبينا محمد ﷺ",
  "اللهم صلِّ على محمد وعلى آله وصحبه وسلِّم",
  "صلّى الله عليه وسلّم — أكثِر من الصلاة على النبي ﷺ",
];

/** Opens external links safely in web and inside an Android WebView wrapper. */
export function openExternal(url: string) {
  if (typeof window === "undefined") return;
  const win = window.open(url, "_blank", "noopener,noreferrer");
  if (!win) window.location.href = url;
}

function SalawatBar() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % SALAWAT.length);
    }, 12000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      dir="rtl"
      className="border-b border-white/5 bg-teal-50/60"
      aria-live="off"
    >
      <div className="page-x mx-auto flex max-w-4xl items-center justify-center gap-2 py-2.5">
        <span className="size-1.5 shrink-0 rounded-full bg-teal-500/70" aria-hidden />
        <p
          key={index}
          className="text-center text-[13px] font-medium leading-relaxed text-teal-700 transition-opacity duration-1000 motion-safe:animate-fade-up sm:text-sm"
        >
          {SALAWAT[index]}
        </p>
        <span className="size-1.5 shrink-0 rounded-full bg-teal-500/70" aria-hidden />
      </div>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-white/5 bg-[rgba(2,7,25,0.75)] backdrop-blur-xl">
      <SalawatBar />
      <div className="page-x mx-auto flex max-w-4xl flex-col items-center justify-center gap-1 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <a
          href={DEV_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            e.preventDefault();
            openExternal(DEV_URL);
          }}
          className="group inline-flex min-h-11 items-center gap-2 rounded-xl px-3 py-1.5 text-[13px] font-semibold text-ink-soft transition-colors hover:bg-white/[0.05] hover:text-teal-900"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="shrink-0 text-teal-500 transition-transform group-hover:scale-110"
            aria-hidden
          >
            <polyline points="8 6 3 12 8 18" />
            <polyline points="16 6 21 12 16 18" />
          </svg>
          <span>تطوير أحمد المدني</span>
        </a>
        <span className="text-[11px] text-ink-soft/60">ahmedelmadni.com</span>
      </div>
    </footer>
  );
}
