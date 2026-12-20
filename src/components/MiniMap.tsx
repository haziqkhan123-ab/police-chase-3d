import { useEffect, useRef } from 'react';
import { CITY_HALF_EXTENT, ROAD_COORDS } from '../game/data';
import { MinimapEntity } from '../game/types';

interface MiniMapProps {
  entities: MinimapEntity[];
  size?: number;
}

export function MiniMap({ entities, size = 148 }: MiniMapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    // Background radar surface
    ctx.fillStyle = 'rgba(10, 14, 21, 0.86)';
    ctx.fillRect(0, 0, size, size);

    const player = entities.find((e) => e.type === 'player') ?? { x: 0, z: 0, yaw: 0, type: 'player' as const };
    const worldRange = 260; // meters visible from center to edge
    const scale = (size / 2) / worldRange;
    const cx = size / 2;
    const cy = size / 2;

    const toMap = (wx: number, wz: number): [number, number] => [
      cx + (wx - player.x) * scale,
      cy + (wz - player.z) * scale,
    ];

    ctx.save();
    ctx.beginPath();
    ctx.rect(2, 2, size - 4, size - 4);
    ctx.clip();

    // Draw city roads from single source of truth
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = Math.max(3, 22 * scale);
    for (const r of ROAD_COORDS) {
      const [vx, y0] = toMap(r, -CITY_HALF_EXTENT);
      const [, y1] = toMap(r, CITY_HALF_EXTENT);
      ctx.beginPath();
      ctx.moveTo(vx, y0);
      ctx.lineTo(vx, y1);
      ctx.stroke();

      const [x0, hy] = toMap(-CITY_HALF_EXTENT, r);
      const [x1] = toMap(CITY_HALF_EXTENT, r);
      ctx.beginPath();
      ctx.moveTo(x0, hy);
      ctx.lineTo(x1, hy);
      ctx.stroke();
    }

    // Draw civilian traffic dots
    ctx.fillStyle = 'rgba(203, 213, 225, 0.55)';
    for (const ent of entities) {
      if (ent.type !== 'traffic') continue;
      const [mx, my] = toMap(ent.x, ent.z);
      if (mx < -6 || mx > size + 6 || my < -6 || my > size + 6) continue;
      ctx.fillRect(mx - 1.5, my - 1.5, 3, 3);
    }

    // Draw criminal blip (clamped to radar edge if far away)
    const crim = entities.find((e) => e.type === 'criminal');
    if (crim) {
      let [mx, my] = toMap(crim.x, crim.z);
      const margin = 9;
      mx = Math.max(margin, Math.min(size - margin, mx));
      my = Math.max(margin, Math.min(size - margin, my));

      ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mx, my, 8, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw player arrow heading
    ctx.save();
    ctx.translate(cx, cy);
    // engine yaw=0 points -Z (up on map), positive yaw turns left (counter-clockwise)
    ctx.rotate(-player.yaw);
    ctx.fillStyle = '#3b82f6';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5.5, 5.5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-5.5, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    // Subtle crisp frame border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, size - 1, size - 1);
  }, [entities, size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className="rounded-lg block shadow-lg"
      aria-label="City mini-map"
    />
  );
}
