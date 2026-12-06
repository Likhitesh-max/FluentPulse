import { useEffect, useRef } from 'react';

export type OrbState = 'idle' | 'listening' | 'speaking' | 'thinking';

interface VoiceOrbVisualizerProps {
  state: OrbState;
  getVolume?: () => number;
  size?: number;
}

interface WaveLayer {
  amplitudeScale: number;
  frequency: number;
  speed: number;
  phaseOffset: number;
  stroke: string;
  fillTop: string;
  lineWidth: number;
  ribbonCount: number;
}

const WAVE_LAYERS: WaveLayer[] = [
  {
    amplitudeScale: 1.05,
    frequency: 1.9,
    speed: 0.065,
    phaseOffset: 0,
    stroke: 'rgba(139, 92, 246, 0.9)',
    fillTop: 'rgba(139, 92, 246, 0.22)',
    lineWidth: 1.8,
    ribbonCount: 7,
  },
  {
    amplitudeScale: 0.88,
    frequency: 2.5,
    speed: -0.055,
    phaseOffset: 1.4,
    stroke: 'rgba(56, 189, 248, 0.95)',
    fillTop: 'rgba(34, 211, 238, 0.22)',
    lineWidth: 1.9,
    ribbonCount: 6,
  },
  {
    amplitudeScale: 0.68,
    frequency: 3.3,
    speed: 0.085,
    phaseOffset: 2.8,
    stroke: 'rgba(224, 242, 254, 0.98)',
    fillTop: 'rgba(255, 255, 255, 0.12)',
    lineWidth: 1.5,
    ribbonCount: 3,
  },
];

export function VoiceOrbVisualizer({
  state,
  getVolume,
  size = 184,
}: VoiceOrbVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<OrbState>(state);
  const getVolumeRef = useRef(getVolume);

  stateRef.current = state;
  getVolumeRef.current = getVolume;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    let frameId = 0;
    let time = 0;
    let smoothedEnergy = 0.12;

    const render = () => {
      const currentState = stateRef.current;
      const liveVol = getVolumeRef.current ? Math.min(1, Math.max(0, getVolumeRef.current())) : 0;

      // Dynamic Siri-like energy scaling up & down
      let targetEnergy = 0.1;
      if (currentState === 'speaking') {
        const organicSpeech =
          0.42 +
          Math.abs(Math.sin(time * 0.11)) * 0.35 +
          Math.abs(Math.cos(time * 0.23)) * 0.2;
        targetEnergy = liveVol > 0.03 ? Math.min(1, 0.35 + liveVol * 0.75) : organicSpeech;
      } else if (currentState === 'listening') {
        const micPulse = 0.26 + Math.abs(Math.sin(time * 0.08)) * 0.16;
        targetEnergy = liveVol > 0.02 ? Math.min(1, 0.28 + liveVol * 0.8) : micPulse;
      } else if (currentState === 'thinking') {
        targetEnergy = 0.28 + Math.sin(time * 0.1) * 0.12;
      }

      smoothedEnergy += (targetEnergy - smoothedEnergy) * 0.22;
      time += currentState === 'idle' ? 0.5 : currentState === 'speaking' ? 1.35 : 1.05;

      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;
      // Scale orb radius up and down like Siri
      const baseRadius = size * 0.38;
      const radius = baseRadius * (0.94 + smoothedEnergy * 0.2);

      // Ambient outer glow
      const glow = ctx.createRadialGradient(cx, cy, radius * 0.3, cx, cy, radius * 1.35);
      if (currentState === 'speaking') {
        glow.addColorStop(0, 'rgba(34, 211, 238, 0.32)');
        glow.addColorStop(0.55, 'rgba(139, 92, 246, 0.2)');
        glow.addColorStop(1, 'rgba(9, 9, 11, 0)');
      } else if (currentState === 'listening') {
        glow.addColorStop(0, 'rgba(99, 102, 241, 0.28)');
        glow.addColorStop(0.55, 'rgba(56, 189, 248, 0.16)');
        glow.addColorStop(1, 'rgba(9, 9, 11, 0)');
      } else {
        glow.addColorStop(0, 'rgba(139, 92, 246, 0.16)');
        glow.addColorStop(1, 'rgba(9, 9, 11, 0)');
      }
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.35, 0, Math.PI * 2);
      ctx.fill();

      // Clip inside glass sphere
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      // Deep sphere interior gradient
      const bgGrad = ctx.createRadialGradient(
        cx - radius * 0.25,
        cy - radius * 0.3,
        radius * 0.1,
        cx,
        cy,
        radius
      );
      bgGrad.addColorStop(0, 'rgba(34, 29, 84, 0.88)');
      bgGrad.addColorStop(0.65, 'rgba(15, 13, 38, 0.96)');
      bgGrad.addColorStop(1, 'rgba(7, 7, 18, 0.99)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

      // Siri-style multi-layered wave ribbons
      const maxAmp = radius * 0.72 * smoothedEnergy;

      for (const layer of WAVE_LAYERS) {
        for (let r = 0; r < layer.ribbonCount; r++) {
          const ratio = r / Math.max(1, layer.ribbonCount - 1);
          const ribbonAmp = maxAmp * layer.amplitudeScale * (0.45 + 0.55 * (1 - ratio * 0.65));
          const phase = time * layer.speed + layer.phaseOffset + r * 0.24;

          ctx.beginPath();
          const steps = 64;
          for (let i = 0; i <= steps; i++) {
            const normX = i / steps;
            const x = cx - radius + normX * radius * 2;
            const envelope = Math.pow(Math.sin(normX * Math.PI), 1.5);
            const yOffset =
              Math.sin(normX * Math.PI * layer.frequency + phase) *
              Math.cos(normX * Math.PI * 0.9 - phase * 0.6) *
              ribbonAmp *
              envelope;
            const y = cy + yOffset;

            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }

          ctx.strokeStyle = layer.stroke;
          ctx.globalAlpha = 0.28 + (1 - ratio) * 0.68;
          ctx.lineWidth = r === 0 ? layer.lineWidth : layer.lineWidth * 0.72;
          ctx.stroke();

          if (r === 0) {
            ctx.lineTo(cx + radius, cy);
            ctx.lineTo(cx - radius, cy);
            ctx.closePath();
            ctx.fillStyle = layer.fillTop;
            ctx.globalAlpha = 0.65;
            ctx.fill();
          }
        }
      }

      ctx.globalAlpha = 1;

      // Center luminous horizon line
      const horizonGrad = ctx.createLinearGradient(cx - radius, cy, cx + radius, cy);
      horizonGrad.addColorStop(0, 'rgba(139, 92, 246, 0)');
      horizonGrad.addColorStop(0.5, 'rgba(224, 242, 254, 0.9)');
      horizonGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.strokeStyle = horizonGrad;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - radius * 0.9, cy);
      ctx.lineTo(cx + radius * 0.9, cy);
      ctx.stroke();

      ctx.restore();

      // Glass rim & top-left specular highlight
      const rimGrad = ctx.createLinearGradient(
        cx - radius,
        cy - radius,
        cx + radius,
        cy + radius
      );
      rimGrad.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
      rimGrad.addColorStop(0.35, 'rgba(165, 180, 252, 0.3)');
      rimGrad.addColorStop(0.7, 'rgba(139, 92, 246, 0.4)');
      rimGrad.addColorStop(1, 'rgba(56, 189, 248, 0.5)');

      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Specular crescent at top
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 4, -Math.PI * 0.72, -Math.PI * 0.3);
      ctx.stroke();

      frameId = requestAnimationFrame(render);
    };

    frameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frameId);
  }, [size]);

  return (
    <div className="relative flex flex-col items-center justify-center">
      <canvas
        ref={canvasRef}
        style={{ width: size, height: size }}
        className="pointer-events-none select-none"
      />
      <div
        className={`-mt-3 h-3.5 w-28 rounded-full blur-md transition-all duration-300 ${
          state === 'speaking'
            ? 'scale-110 bg-cyan-400/45 opacity-100'
            : state === 'listening'
              ? 'scale-105 bg-indigo-500/40 opacity-100'
              : 'scale-95 bg-violet-500/20 opacity-60'
        }`}
      />
    </div>
  );
}
