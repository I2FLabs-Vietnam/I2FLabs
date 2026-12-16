import { useEffect, useRef, useState } from 'react';
import { hardwareGovernor } from '../../engine/omega';
import { KineticSceneManager } from '../core/KineticSceneManager';

interface KineticMonospaceCanvasProps {
  scrollProgressRef?: { current: number };
  maskScale?: number;
  paused?: boolean;
  className?: string;
}

/**
 * Thin React bridge (< 75 lines) mounting the decoupled KineticSceneManager.
 * Falls back gracefully to a static monochrome monogram if WebGL is unavailable.
 */
export default function KineticMonospaceCanvas({
  scrollProgressRef,
  maskScale = 0.72,
  paused = false,
  className = '',
}: KineticMonospaceCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const managerRef = useRef<KineticSceneManager | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (!hardwareGovernor.isWebGLSupported()) {
      setFallbackMode(true);
      return;
    }

    let manager: KineticSceneManager | null = null;
    try {
      manager = new KineticSceneManager({
        container,
        scrollProgressRef,
        maskScale,
      });
      managerRef.current = manager;
      if (paused) manager.setPaused(true);
    } catch {
      setFallbackMode(true);
    }

    return () => {
      managerRef.current = null;
      manager?.dispose();
    };
    // Intentionally omit `paused` so toggling pause never destroys/recreates the WebGL context
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollProgressRef, maskScale]);

  useEffect(() => {
    managerRef.current?.setPaused(paused);
  }, [paused]);

  if (fallbackMode) {
    return (
      <div
        className={`flex items-center justify-center bg-void font-mono text-xs tracking-[0.25em] text-ink-muted ${className}`}
        aria-hidden="true"
      >
        <div className="border border-hairline px-8 py-6 text-center">
          <div className="text-ink-primary tracking-[0.35em] text-sm">I2FLABS // VIETNAM</div>
          <div className="mt-2 text-[10px] text-ink-muted">SOVEREIGN AGENTIC INFRASTRUCTURE</div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden bg-void ${className}`}
      aria-hidden="true"
    />
  );
}
