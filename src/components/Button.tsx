import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  children: ReactNode;
}

const variantClasses: Record<Variant, string> = {
  primary:
    "bg-teal-900 text-paper hover:bg-teal-800 active:bg-teal-950 shadow-card disabled:opacity-40",
  secondary:
    "bg-amber-500 text-teal-950 hover:bg-amber-600 active:bg-amber-600 shadow-card disabled:opacity-40",
  ghost:
    "bg-transparent text-teal-900 hover:bg-teal-50 border border-teal-900/15 disabled:opacity-40",
};

export function Button({ variant = "primary", className = "", children, ...rest }: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3 font-display text-base font-bold transition-all duration-200 ease-out active:scale-[0.97] disabled:cursor-not-allowed disabled:active:scale-100 ${variantClasses[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
