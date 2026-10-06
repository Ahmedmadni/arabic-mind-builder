import { useEffect, useRef } from "react";

/** Soft light that follows the pointer on fine-pointer devices only. */
export function CursorGlow() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) {
      el.style.display = "none";
      return;
    }

    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let tx = x;
    let ty = y;
    let raf = 0;

    const paint = () => {
      x += (tx - x) * 0.14;
      y += (ty - y) * 0.14;
      el.style.transform = `translate3d(${x - 180}px, ${y - 180}px, 0)`;

      const stillMoving = Math.abs(tx - x) > 0.35 || Math.abs(ty - y) > 0.35;
      raf = stillMoving ? requestAnimationFrame(paint) : 0;
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };

    const onMove = (event: PointerEvent) => {
      tx = event.clientX;
      ty = event.clientY;
      schedule();
    };

    // Paint once for layout, then stay idle until the pointer actually moves.
    el.style.transform = `translate3d(${x - 180}px, ${y - 180}px, 0)`;
    window.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      window.removeEventListener("pointermove", onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-0 h-[360px] w-[360px] rounded-full"
      style={{
        background: "radial-gradient(circle, rgba(80,220,200,0.10) 0%, rgba(80,220,200,0) 60%)",
        mixBlendMode: "screen",
      }}
    />
  );
}
