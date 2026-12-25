import { useEffect, useRef } from 'react';
import { usePlayer } from '../context/PlayerContext';

interface VisualizerProps {
  barCount?: number;
  height?: number;
  accent?: string;
}

export function Visualizer({ barCount = 34, height = 40, accent }: VisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { getAnalyser, isPlaying, currentTrack } = usePlayer();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const freqData = new Uint8Array(64);
    const smoothed = new Float32Array(barCount);
    let rafId = 0;
    let phase = 0;

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      const analyser = getAnalyser();
      let hasSignal = false;
      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(freqData);
        for (let i = 0; i < freqData.length; i++) {
          if (freqData[i] > 4) {
            hasSignal = true;
            break;
          }
        }
      }

      phase += isPlaying ? 0.065 : 0.018;
      const gap = Math.max(2, Math.floor(w / (barCount * 3.2)));
      const barW = Math.max(2, (w - gap * (barCount - 1)) / barCount);
      const color = accent || currentTrack?.artwork.accent || '#e8b86d';

      const half = (barCount - 1) / 2;
      for (let i = 0; i < barCount; i++) {
        let target = 0.09;
        // Symmetrical center-weighted mapping across the musical low-mid FFT bins (0..18)
        const dist = Math.abs(i - half) / Math.max(1, half);
        if (hasSignal) {
          const bin = Math.min(20, Math.floor(Math.pow(dist, 1.15) * 16));
          const energy = freqData[bin] / 210;
          const motion = 0.14 * Math.abs(Math.sin(phase * 1.1 + i * 0.45));
          target = Math.max(0.12, Math.min(1, energy * (1 - dist * 0.35) + motion * energy + 0.06));
        } else if (isPlaying) {
          target = 0.16 + 0.48 * (1 - dist * 0.45) * Math.abs(Math.sin(phase + i * 0.38)) * (0.65 + 0.35 * Math.cos(phase * 0.6 + i * 0.2));
        } else {
          target = 0.1 + 0.07 * (1 - dist * 0.5) * Math.sin(phase + i * 0.42);
        }

        smoothed[i] += (target - smoothed[i]) * (isPlaying ? 0.24 : 0.1);
        const bh = Math.max(3, smoothed[i] * (h - 6));
        const x = i * (barW + gap);
        const y = (h - bh) / 2;

        ctx.fillStyle = color;
        ctx.globalAlpha = isPlaying ? 0.38 + smoothed[i] * 0.62 : 0.28;
        ctx.beginPath();
        const r = Math.min(barW / 2, bh / 2, 3);
        ctx.roundRect(x, y, barW, bh, r);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [barCount, getAnalyser, isPlaying, accent, currentTrack?.artwork.accent]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: `${height}px`, display: 'block' }}
      aria-hidden="true"
    />
  );
}
