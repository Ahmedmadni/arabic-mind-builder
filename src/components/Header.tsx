import { Link } from "@tanstack/react-router";
import { IconArrowBack, IconBrain, IconChartLine } from "./Icons";

interface HeaderProps {
  backTo?: string;
  title?: string;
  showProgressLink?: boolean;
}

export function Header({ backTo, title, showProgressLink }: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-teal-900/8 bg-paper/85 backdrop-blur-sm">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
        {backTo ? (
          <Link
            to={backTo}
            className="flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-sm font-semibold text-teal-800 transition-colors hover:bg-teal-50"
          >
            <IconArrowBack className="size-5 rtl:-scale-x-100" />
            رجوع
          </Link>
        ) : (
          <Link to="/" className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-teal-900 text-paper">
              <IconBrain className="size-4.5" />
            </span>
            <span className="font-display text-lg font-extrabold text-teal-900">
              معمل التركيز
            </span>
          </Link>
        )}
        {title && <h1 className="font-display text-base font-bold text-teal-900">{title}</h1>}
        {!title && showProgressLink && (
          <Link
            to="/progress"
            aria-label="لوحة التقدّم"
            className="flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-sm font-semibold text-teal-800 transition-colors hover:bg-teal-50"
          >
            <IconChartLine className="size-5" />
            <span className="hidden sm:inline">تقدّمي</span>
          </Link>
        )}
        {!title && !showProgressLink && <span className="w-16" aria-hidden />}
      </div>
    </header>
  );
}
