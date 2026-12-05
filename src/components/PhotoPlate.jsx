import React, { useEffect, useRef } from 'react';

/**
 * Renders either a real portfolio image (`imageSrc` from the client's PDF)
 * or a high-craft procedural cinema photograph plate so the gallery looks
 * exhibition-ready prior to importing final PDF photos.
 */
export default function PhotoPlate({ item, className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (item.imageSrc) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = 720;
    const h = item.aspect === 'landscape' ? 480 : item.aspect === 'square' ? 640 : 880;
    canvas.width = w;
    canvas.height = h;

    const [c1, c2, c3] = item.palette;

    // Base atmospheric gradient
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, c1);
    bg.addColorStop(0.55, c2);
    bg.addColorStop(1, '#07070a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Light bloom / key light
    const glow = ctx.createRadialGradient(
      w * 0.65,
      h * 0.28,
      10,
      w * 0.65,
      h * 0.28,
      w * 0.72
    );
    glow.addColorStop(0, c3);
    glow.addColorStop(0.35, `${c2}66`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;

    // Motif silhouettes
    if (item.motif === 'coast' || item.motif === 'studio') {
      ctx.fillStyle = 'rgba(7, 9, 14, 0.78)';
      ctx.beginPath();
      ctx.ellipse(w * 0.42, h * 0.85, w * 0.36, h * 0.42, 0, Math.PI, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(w * 0.42, h * 0.42, w * 0.14, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.motif === 'motion' || item.motif === 'nightdrive') {
      for (let i = 0; i < 9; i++) {
        const y = h * (0.45 + i * 0.055);
        const grad = ctx.createLinearGradient(0, y, w, y);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.65, i % 2 === 0 ? c2 : c3);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3 + (i % 3) * 2.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(w * 0.3, y - 24, w * 0.7, y + 18, w, y - 8);
        ctx.stroke();
      }
    } else if (item.motif === 'stage' || item.motif === 'crowd') {
      // Volumetric stage beams
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(w * (0.2 + i * 0.2), 0);
        ctx.lineTo(w * (0.05 + i * 0.25), h);
        ctx.lineTo(w * (0.28 + i * 0.24), h);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? `${c2}33` : `${c3}28`;
        ctx.fill();
      }
    } else {
      // Architectural angular planes
      ctx.fillStyle = 'rgba(8, 10, 15, 0.72)';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(w * 0.48, h * 0.18);
      ctx.lineTo(w * 0.52, h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.beginPath();
      ctx.moveTo(w * 0.52, h);
      ctx.lineTo(w * 0.48, h * 0.18);
      ctx.lineTo(w * 0.9, h * 0.38);
      ctx.lineTo(w * 0.9, h);
      ctx.closePath();
      ctx.fill();
    }

    // Subtle analog film vignette & grain bars
    const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.75);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.62)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }, [item]);

  if (item.imageSrc) {
    return (
      <img
        src={item.imageSrc}
        alt={item.title}
        loading="lazy"
        draggable={false}
        className={`w-full h-full object-cover select-none ${className}`}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      className={`w-full h-full object-cover select-none ${className}`}
    />
  );
}
