import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ComponentType, ReactNode } from "react";
import { Route } from "../src/routes/leaderboard";
import { formatActiveDays } from "../src/lib/leaderboard";

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (config: unknown) => ({ options: config }),
  Link: ({ children, to }: { children: ReactNode; to: string }) =>
    <a href={to}>{children}</a>,
}));
vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({
    data: { rows: [
      { place: 1, sessions_count: 6, active_days: 3, is_me: true },
      { place: 2, sessions_count: 2, active_days: 1, is_me: false },
    ] },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));
vi.mock("../src/components/Header", () => ({ Header: () => null }));
vi.mock("../src/hooks/useAuthSession", () => ({
  useAuthSession: () => ({ user: { id: "test-user" } }),
}));
vi.mock("../src/lib/cloudSync", () => ({ fetchLeaderboard: vi.fn() }));

afterEach(cleanup);

describe("weekly leaderboard active days", () => {
  it("renders the number rather than template-literal source code", () => {
    const Page = Route.options.component as ComponentType;
    render(<Page />);
    expect(screen.getByText("3 أيام نشطة خلال الأسبوع")).toBeTruthy();
    expect(screen.getByText("يوم نشط واحد خلال الأسبوع")).toBeTruthy();
    expect(screen.queryByText(/row\.active_days/)).toBeNull();
  });

  it("uses Arabic singular, dual, plural, and an unavailable-data fallback", () => {
    expect(formatActiveDays(0)).toBe("لا توجد أيام نشطة هذا الأسبوع");
    expect(formatActiveDays(1)).toBe("يوم نشط واحد خلال الأسبوع");
    expect(formatActiveDays(2)).toBe("يومان نشطان خلال الأسبوع");
    expect(formatActiveDays(7)).toBe("7 أيام نشطة خلال الأسبوع");
    expect(formatActiveDays(9)).toBe("عدد الأيام غير متاح");
    expect(formatActiveDays(Number.NaN)).toBe("عدد الأيام غير متاح");
  });
});
