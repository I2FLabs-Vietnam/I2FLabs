import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger);

interface ResearchCardItem {
  name: string;
  kind: string;
  description: string;
  application: string;
}

interface ResearchGroup {
  id: string;
  title: string;
  subtitle: string;
  items: ResearchCardItem[];
}

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const ASCII_BUCKET_COUNT = 16;
const ASCII_PALETTE = Array.from({ length: ASCII_BUCKET_COUNT }, (_, i) => {
  const alpha = 0.04 + (i / (ASCII_BUCKET_COUNT - 1)) * 0.22;
  return `rgba(220, 225, 235, ${alpha.toFixed(3)})`;
});

const CARD_ASCII_STREAMS: Record<string, string> = {
  'AdLIF / SE-AdLIF': 'ADLIF  SE-ADLIF  NEUROTECH  MEMORY  RECALL  I2FLABS  ',
  'Triadic Temporal Cognition (TTC)': 'TTC  TEMPORAL  COGNITION  CONTINUITY  I2FLABS  ',
  'I2A & Mycelial Architecture': 'I2A  MYCELIAL  IMAGINATION  ADAPT  I2FLABS  ',
  'HyperFold (HFR-1)': 'HYPERFOLD  HFR-1  ARCHIVE  QUERY  I2FLABS  ',
  'MACH Protocol': 'MACH  PROTOCOL  LOW-LATENCY  TOOLING  I2FLABS  ',
  PBCE: 'PBCE  BOUNDARY  INTEGRITY  TRUST  I2FLABS  ',
  'A2A Protocol': 'A2A  PROTOCOL  AGENT-TO-AGENT  SYNC  I2FLABS  ',
  'Virtual Sandbox': 'SANDBOX  ISOLATION  CONCURRENT  SAFE  I2FLABS  ',
  'NTBC Consensus': 'NTBC  CONSENSUS  SWARM  CONVERGENCE  I2FLABS  ',
};

function ResearchCard({ item }: { item: ResearchCardItem }) {
  const [hovered, setHovered] = useState(false);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    if (titleRef.current) {
      titleRef.current.textContent = item.name;
    }
  }, [item.name]);

  // Crisp left-to-right ASCII scramble-decode on hover (0 React re-renders per frame)
  useEffect(() => {
    const titleEl = titleRef.current;
    if (!titleEl) return;

    if (!hovered) {
      titleEl.textContent = item.name;
      return;
    }

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const target = item.name;
    const duration = 380;
    const start = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const settledCount = Math.floor(progress * target.length);

      let next = '';
      for (let i = 0; i < target.length; i++) {
        const ch = target[i];
        if (ch === ' ' || i < settledCount) {
          next += ch;
        } else {
          const seed = Math.floor((now * 0.04 + i * 7.3) % SCRAMBLE_CHARS.length);
          next += SCRAMBLE_CHARS[seed];
        }
      }

      titleEl.textContent = next;
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        titleEl.textContent = target;
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [hovered, item.name]);

  // Pointer-reactive ASCII monospace field rendered only while hovered (0 idle cost)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !hovered) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) return;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = '400 11px "JetBrains Mono", ui-monospace, monospace';
    ctx.textBaseline = 'top';

    const stream = CARD_ASCII_STREAMS[item.name] || 'i2flabs.research()  ';
    const cellW = 9;
    const cellH = 15;
    const cols = Math.ceil(width / cellW);
    const rows = Math.ceil(height / cellH);
    const radius = 200;
    const radiusSq = radius * radius;

    let rafId = 0;
    let lastDraw = 0;

    const draw = (now: number) => {
      if (now - lastDraw >= 55 || lastDraw === 0) {
        lastDraw = now;
        ctx.clearRect(0, 0, width, height);

        const tick = prefersReduced ? 0 : Math.floor(now / 95);
        const px = pointerRef.current.x * width;
        const py = pointerRef.current.y * height;

        for (let r = 0; r < rows; r++) {
          const y = r * cellH;
          const dy = y - py;
          const dySq = dy * dy;
          if (dySq >= radiusSq) continue;

          const dir = r % 2 === 0 ? 1 : -1;
          const rowShift = tick * dir + r * 7;

          for (let c = 0; c < cols; c++) {
            const x = c * cellW;
            const dx = x - px;
            const distSq = dx * dx + dySq;
            if (distSq >= radiusSq) continue;

            const proximity = 1 - Math.sqrt(distSq) / radius;
            if (proximity <= 0.02) continue;

            const idx = ((c + rowShift) % stream.length + stream.length) % stream.length;
            const ch = stream[idx];
            if (ch === ' ') continue;

            const bucket = Math.min(
              ASCII_BUCKET_COUNT - 1,
              Math.floor(proximity * (ASCII_BUCKET_COUNT - 1))
            );
            ctx.fillStyle = ASCII_PALETTE[bucket];
            ctx.fillText(ch, x, y);
          }
        }
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [hovered, item.name]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerRef.current.x = (e.clientX - rect.left) / rect.width;
    pointerRef.current.y = (e.clientY - rect.top) / rect.height;
  };

  return (
    <article
      data-convex
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onPointerMove={handlePointerMove}
      className="relative overflow-hidden rounded-lg bg-surface/45 hover:bg-surface/90 p-7 sm:p-9 flex flex-col justify-between transition-colors duration-300 ease-architectural will-change-transform"
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`absolute inset-0 w-full h-full pointer-events-none transition-opacity duration-300 ${
          hovered ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div className="relative z-10">
        <p className="text-sm text-ink-secondary">{item.kind}</p>
        <h4
          ref={titleRef}
          className="mt-2.5 font-display text-2xl sm:text-[26px] font-normal tracking-[-0.025em] text-ink-primary"
        >
          {item.name}
        </h4>
        <p className="mt-4 text-[15px] sm:text-base text-ink-secondary leading-[1.72] max-w-[52ch]">
          {item.description}
        </p>
      </div>

      <p className="relative z-10 mt-8 text-sm text-ink-muted">{item.application}</p>
    </article>
  );
}

export default function AlgorithmsSection() {
  const { t } = useTranslation();
  const sectionRef = useRef<HTMLElement | null>(null);
  const groups = t('algorithms.groups', { returnObjects: true }) as ResearchGroup[];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const groupNodes = gsap.utils.toArray<HTMLElement>('.algo-group');
        groupNodes.forEach((groupEl) => {
          const cards = groupEl.querySelectorAll<HTMLElement>('.algo-card-reveal');
          if (cards.length > 0) {
            gsap.fromTo(
              cards,
              { opacity: 0, y: 26 },
              {
                opacity: 1,
                y: 0,
                duration: 0.7,
                stagger: 0.09,
                ease: 'power3.out',
                scrollTrigger: {
                  trigger: groupEl,
                  start: 'top 84%',
                  once: true,
                },
              }
            );
          }
        });
      });
      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section ref={sectionRef} id="algorithms" className="bg-canvas py-32 sm:py-40">
      <div className="max-w-[1200px] mx-auto px-6 sm:px-10">
        <div className="max-w-2xl reveal-block">
          <div data-convex className="will-change-transform">
            <p className="text-sm font-medium text-ink-secondary mb-4">{t('algorithms.label')}</p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-normal tracking-[-0.025em] leading-[1.14] text-ink-primary">
              {t('algorithms.title')}
            </h2>
            <p className="mt-4 text-base text-ink-secondary leading-[1.7]">
              {t('algorithms.subtitle')}
            </p>
          </div>
        </div>

        {/* Categorized Research Divisions: Neurotechnology & MAS & IoA */}
        <div className="mt-16 space-y-16">
          {Array.isArray(groups) &&
            groups.map((group) => (
              <div key={group.id} className="algo-group">
                <div className="mb-6 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 reveal-block">
                  <h3 className="font-display text-xl sm:text-2xl font-normal tracking-[-0.02em] text-ink-primary">
                    {group.title}
                  </h3>
                  <p className="text-sm text-ink-muted">{group.subtitle}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  {group.items.map((item) => (
                    <div key={item.name} className="algo-card-reveal flex">
                      <ResearchCard item={item} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
        </div>
      </div>
    </section>
  );
}
