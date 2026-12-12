import { useEffect, useRef } from "react";

export function ParticleWaveCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let width = 0;
    let height = 0;

    // Smooth spring-tracked pointer (defaults to right-side focal zone)
    const pointer = { x: 0.72, y: 0.5, tx: 0.72, ty: 0.5 };
    const SPACING = 24;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || 560;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        pointer.tx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        pointer.ty = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      }
    };

    const renderFrame = (time: number) => {
      const t = time * 0.0014;
      pointer.x += (pointer.tx - pointer.x) * 0.1;
      pointer.y += (pointer.ty - pointer.y) * 0.1;

      const px = pointer.x * width;
      const py = pointer.y * height;

      ctx.clearRect(0, 0, width, height);

      const cols = Math.ceil(width / SPACING) + 1;
      const rows = Math.ceil(height / SPACING) + 1;

      for (let i = 0; i < cols; i++) {
        const x = i * SPACING;
        for (let j = 0; j < rows; j++) {
          const y = j * SPACING;

          // Subtle diagonal halftone pulse + interactive cursor lens
          const dist = Math.hypot(x - px, y - py);
          const lens = Math.max(0, 1 - dist / 220);
          const wave = (Math.sin(i * 0.28 + j * 0.28 - t) + 1) * 0.5;

          const radius = 1.1 + wave * 1.1 + lens * 4.4;
          const alpha = 0.14 + wave * 0.16 + lens * 0.68;

          if (lens > 0.05) {
            // Cyan-blue to violet-indigo gradient inside cursor lens
            const r = Math.round(56 + lens * (124 - 56));
            const g = Math.round(189 + lens * (92 - 189));
            const b = Math.round(248 + lens * (255 - 248));
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(0.95, alpha)})`;
          } else {
            ctx.fillStyle = `rgba(148, 163, 184, ${alpha})`;
          }

          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    resize();
    window.addEventListener("resize", buildOrResize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    function buildOrResize() {
      resize();
    }

    if (prefersReducedMotion) {
      renderFrame(0);
    } else {
      const loop = (now: number) => {
        renderFrame(now);
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      window.removeEventListener("resize", buildOrResize);
      window.removeEventListener("pointermove", onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return <canvas ref={canvasRef} className="hero-wave-canvas" aria-hidden="true" />;
}
