import { useEffect, useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { IconArrowBack, IconBrain, IconChartLine } from "./Icons";
import { isMuted, setMuted, unlockAudio, play } from "../lib/neuralAudio";
import { supabase } from "@/integrations/supabase/client";
import { useAuthSession } from "../hooks/useAuthSession";

interface HeaderProps {
  backTo?: string;
  title?: string;
  showProgressLink?: boolean;
}

function SoundToggle() {
  const [muted, setMutedState] = useState(true);
  useEffect(() => {
    setMutedState(isMuted());
  }, []);

  return (
    <button
      type="button"
      aria-pressed={!muted}
      aria-label={muted ? "تفعيل الصوت" : "كتم الصوت"}
      onClick={() => {
        unlockAudio();
        const next = !muted;
        setMuted(next);
        setMutedState(next);
        if (!next) play("tap");
      }}
      className="flex size-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-teal-900 transition-colors hover:bg-white/[0.06]"
    >
      {muted ? (
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M11 5 6 9H3v6h3l5 4V5z" />
          <path d="M22 9l-6 6M16 9l6 6" />
        </svg>
      ) : (
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M11 5 6 9H3v6h3l5 4V5z" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
        </svg>
      )}
    </button>
  );
}

function SignOutButton() {
  const { user } = useAuthSession();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  if (!user) return null;
  return (
    <div className="relative">
      <button
        type="button"
        disabled={busy}
        aria-label="تسجيل الخروج"
        onClick={async () => {
          setBusy(true);
          setError(false);
          try {
            const { error: signOutError } = await supabase.auth.signOut();
            if (signOutError) throw signOutError;
            await router.navigate({ to: "/auth", replace: true });
          } catch {
            setError(true);
          } finally {
            setBusy(false);
          }
        }}
        className="flex size-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-teal-900 transition-colors hover:bg-coral-500/20 hover:text-coral-500"
        title={user.email ?? "خروج"}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      </button>
      {error && (
        <p
          role="alert"
          className="absolute end-0 top-full mt-2 w-56 rounded-xl bg-paper-raised p-3 text-xs text-coral-500 shadow-card"
        >
          تعذّر تسجيل الخروج. تحقق من الاتصال وحاول مرة أخرى.
        </p>
      )}
    </div>
  );
}

export function Header({ backTo, title, showProgressLink }: HeaderProps) {
  return (
    <header className="page-top-safe sticky top-0 z-30 border-b border-white/5 bg-[rgba(5,11,20,0.75)] backdrop-blur-xl">
      <div className="page-x mx-auto flex max-w-4xl items-center justify-between gap-2 py-3 sm:gap-3 sm:py-3.5">
        {backTo ? (
          <Link
            to={backTo}
            className="flex min-h-11 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm font-semibold text-teal-900 transition-colors hover:bg-white/[0.06]"
          >
            <IconArrowBack className="size-5 rtl:-scale-x-100" />
            رجوع
          </Link>
        ) : (
          <Link to="/" className="flex min-h-11 items-center gap-2.5">
            <span className="relative flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-900 to-teal-500 text-paper shadow-[0_0_20px_rgba(80,220,200,0.35)]">
              <IconBrain className="size-5" />
              <span
                className="pointer-events-none absolute inset-0 rounded-xl motion-safe:animate-neural-pulse"
                style={{ boxShadow: "0 0 0 0 rgba(107,240,214,0.4)" }}
              />
            </span>
            <div className="hidden flex-col leading-tight sm:flex">
              <span className="font-display text-base font-extrabold text-teal-900">Brainy</span>
              <span className="text-[10px] font-medium tracking-widest text-ink-soft">
                NEURAL LAB
              </span>
            </div>
          </Link>
        )}
        {title && (
          <h1 className="min-w-0 truncate font-display text-base font-bold text-teal-900">
            {title}
          </h1>
        )}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <SoundToggle />
          {showProgressLink && (
            <Link
              to="/exercises"
              aria-label="كل التمارين"
              className="flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-sm font-semibold text-teal-900 transition-colors hover:bg-white/[0.06]"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="shrink-0"
              >
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
              </svg>
              <span className="hidden sm:inline">التمارين</span>
            </Link>
          )}
          {showProgressLink && (
            <Link
              to="/progress"
              aria-label="خريطة التقدّم"
              className="flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-sm font-semibold text-teal-900 transition-colors hover:bg-white/[0.06]"
            >
              <IconChartLine className="size-4" />
              <span className="hidden sm:inline">تقدّمي</span>
            </Link>
          )}
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
