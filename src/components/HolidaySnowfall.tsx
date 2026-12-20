import React, { useEffect, useRef } from 'react';
import { useBooth } from '../context/useBooth';

interface SnowflakeParticle {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftX: number;
  phase: number;
  opacity: number;
}

const MAX_FLAKES = 28;

export const HolidaySnowfall: React.FC = () => {
  const { isHolidayMode, isDarkMode, step } = useBooth();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Auto-pause on Capture and Studio screens so photography/editing is never distracted
  const isActive = isHolidayMode && step !== 'capture' && step !== 'editor';

  useEffect(() => {
    if (!isActive) return;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotionQuery.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const flakes: SnowflakeParticle[] = Array.from({ length: MAX_FLAKES }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 1.4 + Math.random() * 2.2,
      speedY: 0.35 + Math.random() * 0.55,
      driftX: 0.15 + Math.random() * 0.3,
      phase: Math.random() * Math.PI * 2,
      opacity: 0.22 + Math.random() * 0.28,
    }));

    const flakeRgb = isDarkMode ? '226, 232, 240' : '148, 163, 184';

    const renderFrame = () => {
      if (reducedMotionQuery.matches) {
        ctx.clearRect(0, 0, width, height);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      for (const flake of flakes) {
        flake.y += flake.speedY;
        flake.phase += 0.008;
        flake.x += Math.sin(flake.phase) * flake.driftX;

        if (flake.y > height + flake.radius) {
          flake.y = -flake.radius * 2;
          flake.x = Math.random() * width;
        }
        if (flake.x > width + flake.radius) {
          flake.x = -flake.radius;
        } else if (flake.x < -flake.radius) {
          flake.x = width + flake.radius;
        }

        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${flakeRgb}, ${flake.opacity})`;
        ctx.fill();
      }

      animationFrameId = window.requestAnimationFrame(renderFrame);
    };

    animationFrameId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [isActive, isDarkMode]);

  if (!isActive) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-10"
    />
  );
};
