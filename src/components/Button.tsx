import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  children: ReactNode;
}

const variantClasses: Record<Variant, string> = {
  primary:
    "bg-gradient-to-br from-teal-900 to-teal-500 text-paper shadow-[0_10px_30px_-10px_rgba(80,220,200,0.55)] hover:shadow-[0_14px_40px_-10px_rgba(80,220,200,0.7)] disabled:opacity-40",
  secondary:
    "bg-amber-500 text-teal-950 shadow-[0_10px_30px_-10px_rgba(245,182,74,0.55)] hover:bg-amber-600 disabled:opacity-40",
  ghost:
    "bg-white/[0.04] text-teal-900 border border-white/10 hover:bg-white/[0.08] disabled:opacity-40",
};

export function Button({ variant = "primary", className = "", children, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-6 py-3 font-display text-base font-bold transition-all duration-200 ease-out active:scale-[0.97] disabled:cursor-not-allowed disabled:active:scale-100 ${variantClasses[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
