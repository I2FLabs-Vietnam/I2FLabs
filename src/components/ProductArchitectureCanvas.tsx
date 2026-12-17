import { useEffect, useRef } from 'react';

interface ProductArchitectureCanvasProps {
  activeIndex: number;
  totalLayers: number;
  onSelectLayer?: (index: number) => void;
  className?: string;
}

// Deterministic Fibonacci sphere sample points (computed once, zero GC churn)
const SPHERE_POINTS: Array<[number, number, number]> = Array.from({ length: 30 }, (_, i) => {
  const phi = Math.acos(1 - (2 * (i + 0.5)) / 30);
  const theta = Math.PI * (1 + Math.sqrt(5)) * i;
  return [
    Math.sin(phi) * Math.cos(theta),
    Math.cos(phi),
    Math.sin(phi) * Math.sin(theta),
  ];
});

export default function ProductArchitectureCanvas({
  activeIndex,
  totalLayers,
  onSelectLayer,
  className,
}: ProductArchitectureCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeIdxRef = useRef(activeIndex);
  const pointerRef = useRef({
    nx: 0,
    ny: 0,
    targetNx: 0,
    targetNy: 0,
    hoveredLayer: -1,
  });
  const layerCentersYRef = useRef<number[]>([]);

  useEffect(() => {
    activeIdxRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = reducedMotionQuery.matches;
    let isVisible = false;
    let isDocHidden = document.hidden;
    let rafId: number | null = null;
    let lastTime = performance.now();
    let elapsed = 0;

    let width = 0;
    let height = 0;

    const layerActivation = new Float32Array(totalLayers);
    const layerYPositions = new Float32Array(totalLayers);
    if (activeIdxRef.current >= 0 && activeIdxRef.current < totalLayers) {
      layerActivation[activeIdxRef.current] = 1;
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const projectIso = (
      lx: number,
      ly: number,
      lz: number,
      cx: number,
      baseY: number,
      cosY: number,
      sinY: number,
      squash: number
    ): [number, number] => {
      const rx = lx * cosY - lz * sinY;
      const rz = lx * sinY + lz * cosY;
      return [cx + rx, baseY + rz * squash - ly];
    };

    const drawMotif = (
      layerIdx: number,
      strength: number,
      cx: number,
      baseY: number,
      radius: number,
      cosY: number,
      sinY: number,
      squash: number,
      t: number
    ) => {
      if (strength < 0.02) return;
      const liftY = 14 + strength * 8;
      const alpha = Math.min(1, strength);

      if (layerIdx === 0) {
        // 01 AevumOS: Converging Orbital Rings around Unified Core
        for (let r = 0; r < 3; r++) {
          const ringR = radius * (0.28 + r * 0.16);
          const spin = t * (0.55 - r * 0.14) * (r % 2 === 0 ? 1 : -1);
          const cS = Math.cos(spin);
          const sS = Math.sin(spin);
          ctx.beginPath();
          for (let s = 0; s <= 32; s++) {
            const ang = (s / 32) * Math.PI * 2;
            const px = Math.cos(ang) * ringR;
            const pz = Math.sin(ang) * ringR;
            const tiltedY = liftY + pz * sS * 0.25;
            const [sx, sy] = projectIso(
              px * cS - pz * sS * 0.3,
              tiltedY,
              pz * cS + px * sS * 0.3,
              cx,
              baseY,
              cosY,
              sinY,
              squash
            );
            if (s === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.strokeStyle = `rgba(236, 238, 242, ${(0.22 + (2 - r) * 0.16) * alpha})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        const [coreX, coreY] = projectIso(0, liftY, 0, cx, baseY, cosY, sinY, squash);
        ctx.beginPath();
        ctx.arc(coreX, coreY, 2.4 + Math.sin(t * 2.2) * 0.4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(236, 238, 242, ${0.95 * alpha})`;
        ctx.fill();
      } else if (layerIdx === 1) {
        // 02 PiperNet: Interconnected Peer Mesh & Signal Pulses
        const nodeR = radius * 0.52;
        const nodes: Array<[number, number]> = [];
        for (let n = 0; n < 6; n++) {
          const ang = (n / 6) * Math.PI * 2 + t * 0.18;
          const bob = Math.sin(t * 1.4 + n * 1.1) * 3.5;
          nodes.push(
            projectIso(
              Math.cos(ang) * nodeR,
              liftY + bob,
              Math.sin(ang) * nodeR,
              cx,
              baseY,
              cosY,
              sinY,
              squash
            )
          );
        }
        const centerPt = projectIso(0, liftY + 4, 0, cx, baseY, cosY, sinY, squash);
        ctx.lineWidth = 0.85;
        ctx.strokeStyle = `rgba(220, 225, 235, ${0.32 * alpha})`;
        for (let n = 0; n < 6; n++) {
          const next = nodes[(n + 1) % 6];
          ctx.beginPath();
          ctx.moveTo(nodes[n][0], nodes[n][1]);
          ctx.lineTo(next[0], next[1]);
          ctx.moveTo(nodes[n][0], nodes[n][1]);
          ctx.lineTo(centerPt[0], centerPt[1]);
          ctx.stroke();
        }
        // Travelling pulse dot
        const pulsePhase = (t * 0.75) % 6;
        const pIdx = Math.floor(pulsePhase);
        const pFrac = pulsePhase - pIdx;
        const pA = nodes[pIdx];
        const pB = nodes[(pIdx + 1) % 6];
        ctx.beginPath();
        ctx.arc(
          pA[0] + (pB[0] - pA[0]) * pFrac,
          pA[1] + (pB[1] - pA[1]) * pFrac,
          2,
          0,
          Math.PI * 2
        );
        ctx.fillStyle = `rgba(236, 238, 242, ${0.95 * alpha})`;
        ctx.fill();

        ctx.fillStyle = `rgba(236, 238, 242, ${0.75 * alpha})`;
        for (let n = 0; n < 6; n++) {
          ctx.beginPath();
          ctx.arc(nodes[n][0], nodes[n][1], 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(centerPt[0], centerPt[1], 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (layerIdx === 2) {
        // 03 PiperFlow: Parallel Sequential Flow Tracks & Pulses
        const span = radius * 0.56;
        for (let lane = -1; lane <= 1; lane++) {
          const lz = lane * radius * 0.22;
          ctx.beginPath();
          for (let s = 0; s <= 18; s++) {
            const u = s / 18;
            const lx = (u - 0.5) * 2 * span;
            const arcY = liftY + Math.sin(u * Math.PI) * 10 - Math.abs(lane) * 3;
            const [sx, sy] = projectIso(lx, arcY, lz, cx, baseY, cosY, sinY, squash);
            if (s === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.strokeStyle = `rgba(220, 225, 235, ${(lane === 0 ? 0.45 : 0.25) * alpha})`;
          ctx.lineWidth = lane === 0 ? 1.1 : 0.8;
          ctx.stroke();

          const uPulse = ((t * 0.48 + (lane + 1) * 0.31) % 1 + 1) % 1;
          const px = (uPulse - 0.5) * 2 * span;
          const py = liftY + Math.sin(uPulse * Math.PI) * 10 - Math.abs(lane) * 3;
          const [dx, dy] = projectIso(px, py, lz, cx, baseY, cosY, sinY, squash);
          ctx.beginPath();
          ctx.arc(dx, dy, 1.9, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(236, 238, 242, ${0.95 * alpha})`;
          ctx.fill();
        }
      } else if (layerIdx === 3) {
        // 04 PiperSphere: Rotating 3D Knowledge Point Sphere
        const sr = radius * 0.36;
        const spin = t * 0.45;
        const cSp = Math.cos(spin);
        const sSp = Math.sin(spin);
        for (let p = 0; p < SPHERE_POINTS.length; p++) {
          const [ox, oy, oz] = SPHERE_POINTS[p];
          const rx = ox * cSp - oz * sSp;
          const rz = ox * sSp + oz * cSp;
          const depth = (rz + 1) * 0.5;
          const [sx, sy] = projectIso(
            rx * sr,
            liftY + 4 + oy * sr * 0.72,
            rz * sr,
            cx,
            baseY,
            cosY,
            sinY,
            squash
          );
          ctx.beginPath();
          ctx.arc(sx, sy, 1 + depth * 1.1, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(236, 238, 242, ${(0.25 + depth * 0.7) * alpha})`;
          ctx.fill();
        }
      } else if (layerIdx === 4) {
        // 05 PiperSandbox: Contained Isometric Wireframe Prism
        const half = radius * 0.26;
        const floatY = liftY + 2 + Math.sin(t * 1.4) * 3;
        const h2 = half * 1.25;
        const corners = [
          [-half, 0, -half],
          [half, 0, -half],
          [half, 0, half],
          [-half, 0, half],
          [-half, h2, -half],
          [half, h2, -half],
          [half, h2, half],
          [-half, h2, half],
        ].map(([x, y, z]) => projectIso(x, floatY + y, z, cx, baseY, cosY, sinY, squash));

        ctx.strokeStyle = `rgba(236, 238, 242, ${0.65 * alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let c = 0; c < 4; c++) {
          const nc = (c + 1) % 4;
          ctx.moveTo(corners[c][0], corners[c][1]);
          ctx.lineTo(corners[nc][0], corners[nc][1]);
          ctx.moveTo(corners[c + 4][0], corners[c + 4][1]);
          ctx.lineTo(corners[nc + 4][0], corners[nc + 4][1]);
          ctx.moveTo(corners[c][0], corners[c][1]);
          ctx.lineTo(corners[c + 4][0], corners[c + 4][1]);
        }
        ctx.stroke();
      }
    };

    const drawFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (width <= 0 || height <= 0) {
        if (isVisible && !isDocHidden && !reducedMotion) {
          rafId = requestAnimationFrame(drawFrame);
        }
        return;
      }

      if (!reducedMotion) {
        elapsed += dt;
      }

      const pointer = pointerRef.current;
      const dampPtr = reducedMotion ? 1 : 1 - Math.exp(-9 * dt);
      pointer.nx += (pointer.targetNx - pointer.nx) * dampPtr;
      pointer.ny += (pointer.targetNy - pointer.ny) * dampPtr;

      const actDamp = reducedMotion ? 1 : 1 - Math.exp(-8 * dt);
      const targetIdx = activeIdxRef.current;
      for (let i = 0; i < totalLayers; i++) {
        const target = i === targetIdx ? 1 : 0;
        layerActivation[i] += (target - layerActivation[i]) * actDamp;
      }

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.53;
      const radius = Math.min(width * 0.36, height * 0.31);
      const yaw = 0.7854 + pointer.nx * 0.16; // 45 deg isometric baseline + smooth tilt
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const squash = 0.44 + pointer.ny * 0.05;
      const stepY = Math.min(28, height * 0.088);

      // Compute exploded vertical Y positions dynamically around active layer
      const centerOffset = (totalLayers - 1) * 0.5;
      for (let i = 0; i < totalLayers; i++) {
        let gapOffset = 0;
        for (let j = 0; j < totalLayers; j++) {
          if (layerActivation[j] > 0.005) {
            if (i < j) gapOffset -= 13 * layerActivation[j];
            else if (i > j) gapOffset += 15 * layerActivation[j];
            else gapOffset -= 3 * layerActivation[j];
          }
        }
        layerYPositions[i] = cy + (i - centerOffset) * stepY + gapOffset;
      }
      layerCentersYRef.current = Array.from(layerYPositions);

      // Subtle vertical axis line connecting all 5 layers
      ctx.save();
      ctx.setLineDash([2, 4]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, layerYPositions[0] - 24);
      ctx.lineTo(cx, layerYPositions[totalLayers - 1] + 20);
      ctx.stroke();
      ctx.restore();

      // Draw from bottom layer to top layer (painter's order: 4 -> 0)
      for (let i = totalLayers - 1; i >= 0; i--) {
        const act = layerActivation[i];
        const isHovered = pointer.hoveredLayer === i;
        const baseY = layerYPositions[i];
        const half = radius * (0.64 + act * 0.05);

        const p0 = projectIso(-half, 0, -half, cx, baseY, cosY, sinY, squash);
        const p1 = projectIso(half, 0, -half, cx, baseY, cosY, sinY, squash);
        const p2 = projectIso(half, 0, half, cx, baseY, cosY, sinY, squash);
        const p3 = projectIso(-half, 0, half, cx, baseY, cosY, sinY, squash);

        // Plane body fill
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.lineTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.lineTo(p3[0], p3[1]);
        ctx.closePath();

        ctx.fillStyle = `rgba(27, 29, 35, ${0.58 + act * 0.28})`;
        ctx.fill();

        const strokeAlpha = Math.min(0.88, 0.14 + act * 0.62 + (isHovered ? 0.18 : 0));
        ctx.strokeStyle = `rgba(236, 238, 242, ${strokeAlpha})`;
        ctx.lineWidth = act > 0.35 ? 1.25 : 0.85;
        ctx.stroke();

        // Subtle inner corner tick & layer index label
        const labelAlpha = 0.28 + act * 0.65 + (isHovered ? 0.18 : 0);
        ctx.fillStyle = `rgba(236, 238, 242, ${Math.min(0.95, labelAlpha)})`;
        ctx.font = '500 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`0${i + 1}`, p1[0] + 10, p1[1]);

        // Render bespoke kinetic sculpture morphing cleanly above the active plane
        drawMotif(i, act, cx, baseY, radius, cosY, sinY, squash, elapsed);
      }

      if (isVisible && !isDocHidden && !reducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      } else {
        rafId = null;
      }
    };

    const scheduleStart = () => {
      if (isVisible && !isDocHidden && !reducedMotion && rafId === null) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((e) => e.isIntersecting);
        if (isVisible) {
          resize();
          if (reducedMotion) {
            drawFrame(performance.now());
          } else {
            scheduleStart();
          }
        } else {
          stopLoop();
        }
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);

    const onVisibility = () => {
      isDocHidden = document.hidden;
      if (isDocHidden) stopLoop();
      else scheduleStart();
    };
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      if (reducedMotion) {
        stopLoop();
        drawFrame(performance.now());
      } else {
        scheduleStart();
      }
    };

    const ro = new ResizeObserver(() => {
      resize();
      if (reducedMotion && isVisible) drawFrame(performance.now());
    });
    ro.observe(canvas);

    document.addEventListener('visibilitychange', onVisibility);
    reducedMotionQuery.addEventListener('change', onMotionChange);

    resize();

    return () => {
      stopLoop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      reducedMotionQuery.removeEventListener('change', onMotionChange);
    };
  }, [totalLayers]);

  const findNearestLayer = (clientY: number): number => {
    const canvas = canvasRef.current;
    if (!canvas || layerCentersYRef.current.length === 0) return -1;
    const rect = canvas.getBoundingClientRect();
    const localY = clientY - rect.top;
    let bestIdx = -1;
    let bestDist = 26;
    for (let i = 0; i < layerCentersYRef.current.length; i++) {
      const dist = Math.abs(localY - layerCentersYRef.current[i]);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    return bestIdx;
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        pointerRef.current.targetNx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        pointerRef.current.targetNy = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        pointerRef.current.hoveredLayer = findNearestLayer(e.clientY);
      }}
      onPointerLeave={() => {
        pointerRef.current.targetNx = 0;
        pointerRef.current.targetNy = 0;
        pointerRef.current.hoveredLayer = -1;
      }}
      onClick={(e) => {
        const hit = findNearestLayer(e.clientY);
        if (hit >= 0 && onSelectLayer) {
          onSelectLayer(hit);
        }
      }}
      aria-label="5-layer ecosystem architecture diagram"
      className={className ?? 'w-full h-[260px] sm:h-[320px] cursor-pointer touch-pan-y select-none'}
    />
  );
}
