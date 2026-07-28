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
  useEffect(() => { setMutedState(isMuted()); }, []);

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
      className="flex size-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-teal-900 transition-colors hover:bg-white/[0.06]"
    >
      {muted ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 5 6 9H3v6h3l5 4V5z" />
          <path d="M22 9l-6 6M16 9l6 6" />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 5 6 9H3v6h3l5 4V5z" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
        </svg>
      )}
    </button>
  );
}

export function Header({ backTo, title, showProgressLink }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/5 bg-[rgba(5,11,20,0.75)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-5 py-3.5">
        {backTo ? (
          <Link
            to={backTo}
            className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm font-semibold text-teal-900 transition-colors hover:bg-white/[0.06]"
          >
            <IconArrowBack className="size-5 rtl:-scale-x-100" />
            رجوع
          </Link>
        ) : (
          <Link to="/" className="flex items-center gap-2.5">
            <span className="relative flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-900 to-teal-500 text-paper shadow-[0_0_20px_rgba(80,220,200,0.35)]">
              <IconBrain className="size-5" />
              <span className="pointer-events-none absolute inset-0 rounded-xl motion-safe:animate-neural-pulse" style={{ boxShadow: "0 0 0 0 rgba(107,240,214,0.4)" }} />
            </span>
            <div className="flex flex-col leading-tight">
              <span className="font-display text-base font-extrabold text-teal-900">Brainy</span>
              <span className="text-[10px] font-medium tracking-widest text-ink-soft">NEURAL LAB</span>
            </div>
          </Link>
        )}
        {title && <h1 className="truncate font-display text-base font-bold text-teal-900">{title}</h1>}
        <div className="flex items-center gap-2">
          <SoundToggle />
          {showProgressLink && (
            <Link
              to="/progress"
              aria-label="خريطة التقدّم"
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-sm font-semibold text-teal-900 transition-colors hover:bg-white/[0.06]"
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
