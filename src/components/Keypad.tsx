interface KeypadProps {
  onDigit: (digit: number) => void;
  onBackspace?: () => void;
  onSubmit?: () => void;
  submitLabel?: string;
  submitDisabled?: boolean;
  disabled?: boolean;
}

const ROWS = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
];

export function Keypad({
  onDigit,
  onBackspace,
  onSubmit,
  submitLabel = "تأكيد",
  submitDisabled,
  disabled,
}: KeypadProps) {
  const digitBtn =
    "font-numeric rounded-2xl border border-white/10 bg-white/[0.04] py-4 text-2xl font-semibold text-teal-900 backdrop-blur-xl transition-all duration-150 ease-out hover:bg-white/[0.08] active:scale-95 disabled:opacity-40";

  return (
    <div className="mx-auto grid w-full max-w-xs grid-cols-3 gap-2.5" dir="ltr">
      {ROWS.flat().map((digit) => (
        <button key={digit} type="button" disabled={disabled} onClick={() => onDigit(digit)} className={digitBtn}>
          {digit}
        </button>
      ))}

      <button
        type="button"
        disabled={disabled || !onBackspace}
        onClick={onBackspace}
        aria-label="مسح"
        className="rounded-2xl border border-white/5 bg-white/[0.02] py-4 text-lg font-semibold text-teal-800 transition-all duration-150 ease-out hover:bg-white/[0.06] active:scale-95 disabled:opacity-40"
      >
        ⌫
      </button>

      <button type="button" disabled={disabled} onClick={() => onDigit(0)} className={digitBtn}>
        0
      </button>

      <button
        type="button"
        disabled={disabled || !onSubmit || submitDisabled}
        onClick={onSubmit}
        className="rounded-2xl bg-amber-500 py-4 text-sm font-bold text-teal-950 shadow-[0_10px_25px_-10px_rgba(149,116,255,0.5)] transition-all duration-150 ease-out hover:bg-amber-600 active:scale-95 disabled:opacity-40"
      >
        {submitLabel}
      </button>
    </div>
  );
}
