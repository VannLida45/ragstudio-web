"use client";

import { useEffect, useRef } from "react";

const LINE_COUNT = 36;
const HORIZON = 0.46; // the lines start at this height of the screen
const POINT_GAP = 18; // px between points on a line
const MOUSE_RADIUS = 380; // px around the mouse where the lines bend
const MOUSE_BEND = 22;
const MOUSE_EASE = 0.04;
const SPEED = 0.007;

/**
 * Animated wave lines behind the whole page. Decoration only: it can't be
 * clicked and screen readers skip it. Put page content above it with
 * `relative z-10`. With "reduce motion" on, it draws one still frame.
 */
export function WaveBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let width = 0;
    let height = 0;
    let time = 0;
    let frame = 0;
    const mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const target = { ...mouse };

    function draw() {
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, width, height);

      mouse.x += (target.x - mouse.x) * MOUSE_EASE;
      mouse.y += (target.y - mouse.y) * MOUSE_EASE;

      // Read the tokens each frame, so the lines follow the theme toggle.
      const root = document.documentElement;
      const isDark = root.dataset.theme === "dark";
      ctx.strokeStyle = getComputedStyle(root).getPropertyValue("--ink-primary");

      const horizonY = height * HORIZON;
      for (let i = 0; i < LINE_COUNT; i++) {
        const progress = i / LINE_COUNT;
        const baseY = horizonY + Math.pow(progress, 1.8) * (height - horizonY);

        ctx.globalAlpha = (0.03 + progress * 0.075) * (isDark ? 1 : 0.65);
        ctx.lineWidth = 1 + progress * 0.6;
        ctx.beginPath();
        for (let x = 0; x <= width + POINT_GAP; x += POINT_GAP) {
          const fromCenter = (x - width / 2) / (width / 2);
          const sag =
            (1 - fromCenter * fromCenter) * 45 * Math.sin(progress * Math.PI);
          const wave =
            Math.sin(x * 0.004 + time + i * 0.2) * (10 + progress * 25);
          const distance = Math.hypot(x - mouse.x, baseY - mouse.y);
          const bend = Math.max(0, 1 - distance / MOUSE_RADIUS) * MOUSE_BEND;

          const y = baseY + sag + wave + bend;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    function loop() {
      time += SPEED;
      draw();
      frame = requestAnimationFrame(loop);
    }

    function resize() {
      if (!canvas || !ctx) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (reduceMotion) draw();
    }

    function moveMouse(event: MouseEvent) {
      target.x = event.clientX;
      target.y = event.clientY;
    }

    resize();
    window.addEventListener("resize", resize);

    // The still frame must also follow the theme toggle.
    const themeObserver = new MutationObserver(draw);
    if (reduceMotion) {
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme"],
      });
    } else {
      window.addEventListener("mousemove", moveMouse);
      loop();
    }

    return () => {
      cancelAnimationFrame(frame);
      themeObserver.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", moveMouse);
    };
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div className="bg-ink/5 rounded-pill absolute top-1/4 left-1/2 size-144 -translate-x-1/2 blur-3xl" />
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
    </div>
  );
}
