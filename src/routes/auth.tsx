import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuthSession } from "../hooks/useAuthSession";
import { resolveAuthRedirect } from "@/lib/authRedirect";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
  head: () => ({
    meta: [
      { title: "تسجيل الدخول — Brainy" },
      { name: "description", content: "سجّل دخولك أو أنشئ حسابًا لحفظ تقدّمك ومزامنته." },
    ],
  }),
});

type Mode = "signin" | "signup";

function AuthPage() {
  const navigate = useNavigate();
  const { session } = useAuthSession();
  const [mode, setMode] = useState<Mode>("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (session) void navigate({ to: "/", replace: true });
  }, [session, navigate]);

  const authRedirect = resolveAuthRedirect(
    import.meta.env.VITE_BRAINY_AUTH_REDIRECT_URL,
    window.location.origin,
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setInfo(null);
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: authRedirect },
        });
        if (error) throw error;
        setInfo("تم إنشاء الحساب — إذا طُلب تأكيد البريد، افحص بريدك.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "حدث خطأ ما";
      setErr(msg);
    } finally {
      setBusy(false);
    }
  }

  async function oauth(provider: "google" | "apple") {
    setErr(null);
    setBusy(true);
    try {
      const res = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: authRedirect,
      });
      if (res.error) throw res.error instanceof Error ? res.error : new Error(String(res.error));
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "فشل تسجيل الدخول";
      setErr(msg);
      setBusy(false);
    }
  }

  return (
    <div className="min-h-dvh flex items-center justify-center px-4 py-12">
      <div className="glass w-full max-w-md rounded-3xl p-7 shadow-card">
        <div className="text-center mb-6">
          <div className="inline-flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-900 to-teal-500 text-paper shadow-[0_0_30px_rgba(51,239,255,0.4)] mb-3">
            <span className="font-display text-xl font-black">B</span>
          </div>
          <h1 className="font-display text-2xl font-extrabold text-teal-900">
            {mode === "signup" ? "أنشئ حسابك" : "أهلاً بعودتك"}
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            {mode === "signup"
              ? "احفظ تقدّمك، شاراتك، وسلسلتك عبر أجهزتك."
              : "سجّل دخولك لمتابعة تدريبك."}
          </p>
        </div>

        <div className="grid gap-2 mb-5">
          <button
            onClick={() => oauth("google")}
            disabled={busy}
            className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm font-semibold text-teal-900 transition-colors hover:bg-white/[0.06] disabled:opacity-50"
          >
            <svg width="18" height="18" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.83z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.83C6.71 7.31 9.14 5.38 12 5.38z"
              />
            </svg>
            متابعة عبر Google
          </button>
          <button
            onClick={() => oauth("apple")}
            disabled={busy}
            className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm font-semibold text-teal-900 transition-colors hover:bg-white/[0.06] disabled:opacity-50"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.05 12.04c-.03-2.94 2.4-4.35 2.51-4.42-1.37-2-3.5-2.28-4.26-2.31-1.81-.18-3.53 1.07-4.45 1.07-.92 0-2.34-1.04-3.85-1.01-1.98.03-3.81 1.15-4.83 2.92-2.06 3.57-.53 8.85 1.48 11.75.98 1.42 2.15 3.02 3.68 2.96 1.48-.06 2.04-.96 3.83-.96 1.79 0 2.29.96 3.85.93 1.59-.03 2.6-1.45 3.57-2.88 1.13-1.66 1.6-3.27 1.62-3.35-.04-.02-3.1-1.19-3.15-4.7zM14.28 3.62c.82-.99 1.37-2.37 1.22-3.74-1.18.05-2.6.78-3.45 1.77-.76.87-1.42 2.27-1.24 3.62 1.31.1 2.65-.66 3.47-1.65z" />
            </svg>
            متابعة عبر Apple
          </button>
        </div>

        <div className="flex items-center gap-3 mb-5">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-[11px] font-medium tracking-wider text-ink-soft">أو</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <form onSubmit={submit} className="grid gap-3">
          <div>
            <label htmlFor="auth-email" className="mb-1 block text-xs font-semibold text-ink-soft">
              البريد الإلكتروني
            </label>
            <input
              id="auth-email"
              autoComplete="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-teal-900 outline-none focus:border-teal-500"
              placeholder="you@example.com"
              dir="ltr"
            />
          </div>
          <div>
            <label
              htmlFor="auth-password"
              className="mb-1 block text-xs font-semibold text-ink-soft"
            >
              كلمة السر
            </label>
            <input
              id="auth-password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-teal-900 outline-none focus:border-teal-500"
              placeholder="••••••••"
              dir="ltr"
            />
          </div>

          {err && (
            <p className="rounded-lg bg-coral-500/10 px-3 py-2 text-xs text-coral-500">{err}</p>
          )}
          {info && (
            <p className="rounded-lg bg-teal-500/10 px-3 py-2 text-xs text-teal-500">{info}</p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="mt-2 rounded-2xl bg-gradient-to-br from-teal-900 to-teal-500 px-5 py-3 text-sm font-bold text-paper shadow-[0_0_20px_rgba(51,239,255,0.35)] transition-transform hover:scale-[1.01] disabled:opacity-50"
          >
            {busy ? "جارٍ..." : mode === "signup" ? "إنشاء حساب" : "دخول"}
          </button>
        </form>

        <div className="mt-5 text-center text-sm text-ink-soft">
          {mode === "signup" ? "عندك حساب بالفعل؟ " : "مش عندك حساب؟ "}
          <button
            onClick={() => {
              setMode(mode === "signup" ? "signin" : "signup");
              setErr(null);
              setInfo(null);
            }}
            className="font-semibold text-teal-500 hover:underline"
          >
            {mode === "signup" ? "سجّل دخول" : "أنشئ واحدًا"}
          </button>
        </div>
      </div>
    </div>
  );
}
