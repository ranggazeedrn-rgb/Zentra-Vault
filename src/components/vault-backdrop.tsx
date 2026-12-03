'use client';

import { useEffect, useRef } from 'react';

interface Dot {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  rate: number;
}

export function VaultBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;
    let linkDist = 110;
    let dots: Dot[] = [];
    let frame = 0;

    const paint = (time: number) => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < dots.length; i++) {
        const a = dots[i];
        for (let j = i + 1; j < dots.length; j++) {
          const b = dots[j];
          const distance = Math.hypot(a.x - b.x, a.y - b.y);
          if (distance > linkDist) continue;
          const strength = 1 - distance / linkDist;
          ctx.strokeStyle = `rgba(140, 181, 248, ${(0.03 + strength * 0.07).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      for (const dot of dots) {
        const alpha = 0.1 + 0.26 * (0.5 + 0.5 * Math.sin(time * 0.001 * dot.rate + dot.phase));
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(160, 196, 255, ${alpha.toFixed(3)})`;
        ctx.fill();
      }
    };

    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineWidth = 0.6;
      linkDist = Math.max(96, Math.min(150, width / 11));
      const count = Math.round(Math.min(90, Math.max(40, width / 16)));
      dots = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.5 + Math.random() * 1.1,
        vx: (Math.random() - 0.5) * 0.05,
        vy: 0.04 + Math.random() * 0.14,
        phase: Math.random() * Math.PI * 2,
        rate: 0.4 + Math.random() * 0.8,
      }));
      paint(0);
    };

    const step = (time: number) => {
      for (const dot of dots) {
        dot.y -= dot.vy;
        dot.x += dot.vx;
        if (dot.y < -4) {
          dot.y = height + 4;
          dot.x = Math.random() * width;
        }
        if (dot.x < -4) dot.x = width + 4;
        if (dot.x > width + 4) dot.x = -4;
      }
      paint(time);
      frame = requestAnimationFrame(step);
    };

    resize();
    window.addEventListener('resize', resize);
    if (!reduce) frame = requestAnimationFrame(step);

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div aria-hidden="true" className="bg-layers">
      <div className="bg-ring-move">
        <div className="bg-dial" />
        <div className="bg-ring" />
      </div>
      <div className="bg-aurora" />
      <div className="bg-aurora-2" />
      <div className="bg-aurora-3" />
      <div className="bg-radar" />
      <canvas ref={canvasRef} className="bg-dust" />
      <div className="bg-vignette" />
      <div className="bg-noise" />
    </div>
  );
}
