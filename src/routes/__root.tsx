import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { BrainStateProvider } from "../components/brain/BrainStateContext";
import { CursorGlow } from "../components/brain/CursorGlow";
import { UpdatePrompt } from "../components/UpdatePrompt";
import { AchievementToast } from "../components/AchievementToast";
import { useAuthSession } from "../hooks/useAuthSession";
import { AuthProvider } from "../components/AuthProvider";
import { ProgressSync } from "../components/ProgressSync";
import { useProgressAccount } from "../lib/progressAccount";
import { SiteFooter } from "../components/SiteFooter";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="glass max-w-md rounded-3xl p-8 text-center">
        <h1 className="font-numeric text-7xl font-bold text-teal-900">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-ink">الصفحة غير موجودة</h2>
        <p className="mt-2 text-sm text-ink-soft">المسار اللي بتحاول تفتحه مش موجود أو اتنقل.</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-2xl bg-teal-900 px-5 py-2.5 text-sm font-bold text-paper transition-transform hover:scale-[1.02]"
          >
            العودة للرئيسية
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="glass max-w-md rounded-3xl p-8 text-center">
        <h1 className="text-xl font-semibold text-ink">حصل خطأ غير متوقع</h1>
        <p className="mt-2 text-sm text-ink-soft">حاول تعمل تحديث للصفحة أو ارجع للرئيسية.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="rounded-2xl bg-teal-900 px-4 py-2 text-sm font-bold text-paper"
          >
            حاول تاني
          </button>
          <a
            href="/"
            className="rounded-2xl border border-white/10 px-4 py-2 text-sm font-medium text-ink hover:bg-white/5"
          >
            الرئيسية
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Brainy — درّب عقلك، طوّر تركيزك" },
      {
        name: "description",
        content:
          "Brainy — مساحة تفاعلية حية لتدريب الذاكرة والانتباه وسرعة التفكير عبر تمارين قصيرة مستوحاة من علم الأعصاب.",
      },
      { name: "theme-color", content: "#050b14" },
      { property: "og:title", content: "Brainy — درّب عقلك، طوّر تركيزك" },
      {
        property: "og:description",
        content: "تجربة عصبية غامرة: عقل نابض، مسارات ضوئية، و15 تمرينًا لتنشيط الذاكرة والتركيز.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Brainy — درّب عقلك، طوّر تركيزك" },
      { name: "twitter:description", content: "تجربة عصبية غامرة لتدريب الذاكرة والتركيز." },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800;900&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrainStateProvider>
          <CursorGlow />
          <div className="relative z-10 flex min-h-dvh flex-col">
            <div className="flex-1">
              <AuthGate>
                <Outlet />
              </AuthGate>
            </div>
            <SiteFooter />
          </div>

          <UpdatePrompt />
          <AchievementToast />
        </BrainStateProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

function AuthGate({ children }: { children: ReactNode }) {
  const { session, loading, user, error, retry } = useAuthSession();
  const progress = useProgressAccount();
  const router = useRouter();
  const pathname = router.state.location.pathname;
  const isAuthRoute = pathname === "/auth";

  useEffect(() => {
    if (loading || error) return;
    if (!session && !isAuthRoute) {
      router.navigate({ to: "/auth", replace: true });
    }
  }, [loading, error, session, isAuthRoute, router]);

  if (error)
    return (
      <div
        role="alert"
        className="page-x mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 text-center"
      >
        <p>تعذّر التحقق من تسجيل الدخول. تحقق من اتصالك وحاول مرة أخرى.</p>
        <button
          type="button"
          onClick={retry}
          className="rounded-xl bg-teal-900 px-5 py-3 font-bold text-paper"
        >
          إعادة المحاولة
        </button>
      </div>
    );

  if (loading || !progress.ready || progress.userId !== (user?.id ?? null)) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="size-10 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
      </div>
    );
  }
  if (!session && !isAuthRoute) return null;
  return (
    <div key={user?.id ?? "signed-out"}>
      {user && <ProgressSync />}
      {children}
    </div>
  );
}
