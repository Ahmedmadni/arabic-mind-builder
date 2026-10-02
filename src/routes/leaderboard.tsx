import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Header } from "../components/Header";
import { fetchLeaderboard } from "../lib/cloudSync";
import { useAuthSession } from "../hooks/useAuthSession";

export const Route = createFileRoute("/leaderboard")({
  head: () => ({
    meta: [
      { title: "Brainy — لوحة الصدارة الأسبوعية" },
      { name: "description", content: "شوف ترتيبك بين متدربي العقل هذا الأسبوع." },
      { property: "og:title", content: "Brainy — لوحة الصدارة الأسبوعية" },
      { property: "og:description", content: "لوحة صدارة أسبوعية لجلسات تدريب العقل." },
    ],
  }),
  component: LeaderboardPage,
});

function LeaderboardPage() {
  const { user } = useAuthSession();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["leaderboard-weekly", user?.id],
    enabled: Boolean(user),
    queryFn: fetchLeaderboard,
    staleTime: 60_000,
  });

  return (
    <div className="min-h-dvh">
      <Header backTo="/" title="لوحة الصدارة الأسبوعية" />
      <main className="page-x page-bottom-safe mx-auto flex max-w-2xl flex-col gap-4 pt-8">
        <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-5 backdrop-blur-xl">
          <p className="text-sm text-ink-soft">
            الترتيب مبني على عدد الجلسات المسجّلة خلال الـ 7 أيام الماضية.
          </p>
        </div>

        {isLoading ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-8 text-center text-sm text-ink-soft">
            جاري تحميل الترتيب…
          </div>
        ) : isError ? (
          <div
            role="alert"
            className="rounded-2xl border border-white/10 p-6 text-center text-sm text-ink-soft"
          >
            تعذّر تحميل الترتيب.
            <button type="button" onClick={() => void refetch()} className="ms-3 underline">
              إعادة المحاولة
            </button>
          </div>
        ) : !data || data.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-8 text-center text-sm text-ink-soft">
            لسه مفيش نتائج هذا الأسبوع. كن أنت أول واحد!
            <div className="mt-4">
              <Link
                to="/"
                className="inline-flex rounded-xl bg-teal-900 px-4 py-2 text-xs font-bold text-paper"
              >
                ابدأ تمرين الآن
              </Link>
            </div>
          </div>
        ) : (
          <ol className="flex flex-col gap-2">
            {data.map((row, i) => {
              const isMe = user?.id === row.user_id;
              const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`;
              return (
                <li
                  key={row.user_id}
                  className={`flex items-center gap-3 rounded-2xl border p-3.5 backdrop-blur-xl ${
                    isMe
                      ? "border-teal-500/50 bg-gradient-to-br from-teal-900/25 to-teal-500/10 shadow-[0_10px_30px_-15px_rgba(80,220,200,0.6)]"
                      : "border-white/10 bg-white/[0.03]"
                  }`}
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.04] text-lg font-bold text-teal-900">
                    {medal}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-bold text-teal-900">
                      {isMe ? "أنت" : `متدرّب ${row.user_id.slice(0, 6)}`}
                    </p>
                    <p className="text-[11px] text-ink-soft">
                      آخر جلسة: {new Date(row.last_session_at).toLocaleDateString("ar-EG")}
                    </p>
                  </div>
                  <div className="text-left">
                    <p className="font-numeric text-lg font-bold text-teal-900">
                      {row.sessions_count}
                    </p>
                    <p className="text-[10px] text-ink-soft">جلسة</p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </main>
    </div>
  );
}
