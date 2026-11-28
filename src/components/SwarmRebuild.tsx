import { useCallback, useEffect, useRef, useState } from 'react';
import { swarmAudio } from '../utils/swarmAudio';

type RebuildPhase = 'idle' | 'building' | 'fading';

interface ArrowStyle {
  fill: string;
  stroke: string;
}

interface ArrowAgent {
  id: number;
  fill: string;
  stroke: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  isBusy: boolean;
  angle: number;
  orbitOffset: number;
  orbitRadius: number;
  orbitSpeed: number;
  scale: number;
}

interface ActiveSelectionBox {
  id: number;
  left: number;
  top: number;
  width: number;
  height: number;
  kind: 'box' | 'text' | 'image';
  caretX?: number;
  caretY?: number;
  caretHeight?: number;
}

// Exclusive Black & Crimson Red arrow palette
const ARROW_STYLES: ArrowStyle[] = [
  { fill: '#D7192D', stroke: '#080808' },
  { fill: '#0A0A0A', stroke: '#D7192D' },
  { fill: '#EF233C', stroke: '#080808' },
  { fill: '#121212', stroke: '#D7192D' },
  { fill: '#B41224', stroke: '#080808' },
  { fill: '#080808', stroke: '#EF233C' },
];

const REBUILD_SPEED = 0.25;
const TOTAL_ARROWS = 24;

function createArrowPool(count: number, cx: number, cy: number): ArrowAgent[] {
  return Array.from({ length: count }, (_, id) => {
    const style = ARROW_STYLES[id % ARROW_STYLES.length];
    return {
      id,
      fill: style.fill,
      stroke: style.stroke,
      x: cx + (Math.random() - 0.5) * 260,
      y: cy + (Math.random() - 0.5) * 140,
      targetX: cx,
      targetY: cy,
      isBusy: false,
      angle: 0,
      orbitOffset: (id / count) * Math.PI * 2,
      orbitRadius: 38 + (id % 5) * 24 + Math.random() * 14,
      orbitSpeed: (id % 2 === 0 ? 1 : -1) * (0.95 + (id % 4) * 0.25),
      scale: 0.92 + (id % 3) * 0.1,
    };
  });
}

export default function SwarmRebuild() {
  const [phase, setPhase] = useState<RebuildPhase>('idle');
  const [activeBoxes, setActiveBoxes] = useState<ActiveSelectionBox[]>([]);
  const [arrows, setArrows] = useState<ArrowAgent[]>([]);

  const phaseRef = useRef<RebuildPhase>('idle');
  const runIdRef = useRef(0);
  const mouseRef = useRef({
    x: typeof window !== 'undefined' ? window.innerWidth * 0.5 : 500,
    y: typeof window !== 'undefined' ? window.innerHeight * 0.35 : 300,
    active: false,
    lastMovedAt: 0,
  });
  const scrollStateRef = useRef({
    lastY: typeof window !== 'undefined' ? window.scrollY : 0,
    velocity: 0,
    cascadeOffset: 0,
    progress: 0,
    lastScrolledAt: 0,
  });
  const arrowsRef = useRef<ArrowAgent[]>([]);
  const activeBoxesRef = useRef<Map<number, ActiveSelectionBox>>(new Map());
  const revealedElementsRef = useRef<HTMLElement[]>([]);

  // Unlock subtle Web Audio only after first user interaction
  useEffect(() => {
    const unlockOnce = () => {
      swarmAudio.unlock();
    };
    window.addEventListener('pointerdown', unlockOnce, { once: true, passive: true });
    window.addEventListener('keydown', unlockOnce, { once: true, passive: true });
    window.addEventListener('wheel', unlockOnce, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
      window.removeEventListener('wheel', unlockOnce);
    };
  }, []);

  // Track mouse pointer
  useEffect(() => {
    const onPointerMove = (e: MouseEvent) => {
      mouseRef.current = {
        x: e.clientX,
        y: e.clientY,
        active: true,
        lastMovedAt: performance.now(),
      };
    };
    window.addEventListener('mousemove', onPointerMove, { passive: true });
    return () => window.removeEventListener('mousemove', onPointerMove);
  }, []);

  // Track webpage scroll so arrows move downwards in sync with user scroll
  useEffect(() => {
    const onScroll = () => {
      const currentY = window.scrollY;
      const deltaY = currentY - scrollStateRef.current.lastY;
      scrollStateRef.current.lastY = currentY;
      scrollStateRef.current.lastScrolledAt = performance.now();

      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      scrollStateRef.current.progress = Math.min(1, Math.max(0, currentY / maxScroll));

      scrollStateRef.current.velocity = Math.max(
        -120,
        Math.min(180, scrollStateRef.current.velocity + deltaY * 0.65)
      );
      scrollStateRef.current.cascadeOffset = Math.max(
        -100,
        Math.min(200, scrollStateRef.current.cascadeOffset + deltaY * 0.55)
      );
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const restoreAllElements = useCallback(() => {
    document.documentElement.classList.remove('swarm-active');
    revealedElementsRef.current.forEach((el) => {
      el.removeAttribute('data-swarm-revealed');
      el.removeAttribute('data-swarm-pending');
      el.style.clipPath = '';
      el.style.transition = '';
    });
    const allTargets = document.querySelectorAll<HTMLElement>('[data-swarm]');
    allTargets.forEach((el) => {
      el.removeAttribute('data-swarm-revealed');
      el.removeAttribute('data-swarm-pending');
      el.style.clipPath = '';
      el.style.transition = '';
    });
    revealedElementsRef.current = [];
  }, []);

  const exitSwarm = useCallback(() => {
    runIdRef.current += 1;
    phaseRef.current = 'idle';
    setPhase('idle');
    activeBoxesRef.current.clear();
    setActiveBoxes([]);
    restoreAllElements();
  }, [restoreAllElements]);

  // 60fps swarm physics loop at 0.25x speed + downward scroll motion
  useEffect(() => {
    if (phase === 'idle') return;

    let rafId = 0;

    const tick = () => {
      const currentPhase = phaseRef.current;
      if (currentPhase === 'idle') return;

      const perfNow = performance.now();
      const now = perfNow / 1000;

      scrollStateRef.current.velocity *= 0.88;
      scrollStateRef.current.cascadeOffset *= 0.91;

      const recentlyScrolled = perfNow - scrollStateRef.current.lastScrolledAt < 900;
      const recentlyMovedMouse =
        mouseRef.current.active && perfNow - mouseRef.current.lastMovedAt < 1800;

      const scrollMappedY =
        window.innerHeight * (0.22 + scrollStateRef.current.progress * 0.62);

      const baseAnchorX = recentlyMovedMouse
        ? mouseRef.current.x
        : window.innerWidth * 0.5 + Math.cos(now * 0.55 * REBUILD_SPEED) * 140;

      const baseAnchorY = recentlyScrolled
        ? Math.min(
            window.innerHeight - 56,
            Math.max(56, scrollMappedY + scrollStateRef.current.cascadeOffset)
          )
        : Math.min(
            window.innerHeight - 52,
            Math.max(window.innerHeight * 0.6, scrollMappedY + Math.sin(now * 0.7 * REBUILD_SPEED) * 40)
          );

      arrowsRef.current = arrowsRef.current.map((a) => {
        let tx = a.targetX;
        let ty = a.targetY;

        if (currentPhase === 'building' && !a.isBusy) {
          const angle = a.orbitOffset + now * a.orbitSpeed * REBUILD_SPEED;
          const wobble = Math.sin(now * 2.0 * REBUILD_SPEED + a.id) * 10;
          const streamDrop =
            scrollStateRef.current.velocity * (0.5 + (a.id % 4) * 0.22);

          tx = baseAnchorX + Math.cos(angle) * (a.orbitRadius + wobble);
          ty = Math.min(
            window.innerHeight - 24,
            Math.max(
              24,
              baseAnchorY + Math.sin(angle) * (a.orbitRadius * 0.72 + wobble) + streamDrop
            )
          );
        } else if (currentPhase === 'fading') {
          tx = a.x;
          ty = a.y + 48;
        }

        const stiffness = currentPhase === 'building' && a.isBusy ? 0.14 : 0.09;

        const dx = tx - a.x;
        const dy = ty - a.y;
        const nx = a.x + dx * stiffness;
        const ny = a.y + dy * stiffness;

        const downwardBias = Math.max(-18, Math.min(28, dy * 0.22));
        const tilt = Math.max(-28, Math.min(28, dx * 0.14 + downwardBias * 0.35));

        return {
          ...a,
          x: nx,
          y: ny,
          angle: a.angle + (tilt - a.angle) * 0.18,
        };
      });

      setArrows([...arrowsRef.current]);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase]);

  const startSwarmRebuild = useCallback(async () => {
    const myRunId = ++runIdRef.current;
    restoreAllElements();
    activeBoxesRef.current.clear();
    setActiveBoxes([]);

    const targets = Array.from(
      document.querySelectorAll<HTMLElement>('[data-swarm]')
    ).filter((el) => {
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });

    if (targets.length === 0) return;

    const targetStates: ('pending' | 'building' | 'done')[] = targets.map((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.bottom < 0) {
        el.removeAttribute('data-swarm-pending');
        el.setAttribute('data-swarm-revealed', 'true');
        el.style.clipPath = '';
        return 'done';
      }
      el.removeAttribute('data-swarm-revealed');
      el.setAttribute('data-swarm-pending', 'true');
      el.style.clipPath = '';
      return 'pending';
    });

    document.documentElement.classList.add('swarm-active');
    revealedElementsRef.current = targets;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    arrowsRef.current = createArrowPool(TOTAL_ARROWS, vw * 0.5, vh * 0.32);

    phaseRef.current = 'building';
    setPhase('building');

    const sleep = (ms: number) =>
      new Promise<void>((resolve) => window.setTimeout(resolve, ms));

    await sleep(60);
    if (runIdRef.current !== myRunId) return;

    let completedCount = targetStates.filter((s) => s === 'done').length;
    const WORKER_LANES = 6;

    const syncBoxes = () => {
      setActiveBoxes(Array.from(activeBoxesRef.current.values()));
    };

    const claimNextVisibleTarget = (): number | null => {
      const viewportLimit = window.innerHeight * 0.96;
      for (let i = 0; i < targets.length; i++) {
        if (targetStates[i] !== 'pending') continue;
        const rect = targets[i].getBoundingClientRect();
        if (rect.bottom < -40) {
          targets[i].removeAttribute('data-swarm-pending');
          targets[i].setAttribute('data-swarm-revealed', 'true');
          targets[i].style.clipPath = '';
          targetStates[i] = 'done';
          completedCount += 1;
          continue;
        }
        if (rect.top <= viewportLimit) {
          targetStates[i] = 'building';
          return i;
        }
      }
      return null;
    };

    const hasRemainingTargets = () =>
      targetStates.some((s) => s === 'pending');

    const setWorkerBusy = (workerId: number, busy: boolean) => {
      const helperStart = WORKER_LANES + workerId * 3;
      arrowsRef.current = arrowsRef.current.map((a, idx) =>
        idx === workerId || (idx >= helperStart && idx < helperStart + 3)
          ? { ...a, isBusy: busy }
          : a
      );
    };

    const runWorker = async (workerId: number) => {
      const leadArrowIdx = workerId;
      const helperStart = WORKER_LANES + workerId * 3;

      while (true) {
        if (runIdRef.current !== myRunId) return;

        const myIndex = claimNextVisibleTarget();
        if (myIndex === null) {
          if (!hasRemainingTargets()) {
            setWorkerBusy(workerId, false);
            return;
          }
          setWorkerBusy(workerId, false);
          await sleep(75);
          continue;
        }

        setWorkerBusy(workerId, true);

        const el = targets[myIndex];
        const kind = (el.dataset.swarm as 'box' | 'text' | 'image') || 'box';

        const startRect = el.getBoundingClientRect();
        const tx = startRect.left;
        const ty = startRect.top;

        arrowsRef.current = arrowsRef.current.map((a, idx) => {
          if (idx === leadArrowIdx) {
            return { ...a, targetX: tx, targetY: ty };
          }
          if (idx >= helperStart && idx < helperStart + 3) {
            const spreadAngle = ((idx - helperStart + myIndex) / 3) * Math.PI * 2;
            return {
              ...a,
              targetX: Math.min(
                window.innerWidth - 32,
                Math.max(16, tx + startRect.width * 0.5 + Math.cos(spreadAngle) * 110)
              ),
              targetY: Math.min(
                window.innerHeight - 32,
                Math.max(16, ty + startRect.height * 0.5 + Math.sin(spreadAngle) * 70)
              ),
            };
          }
          return a;
        });

        await sleep(Math.round((35 + (workerId % 3) * 12) / REBUILD_SPEED));
        if (runIdRef.current !== myRunId) return;

        swarmAudio.playDragStart();

        const steps = kind === 'text' ? 7 : kind === 'image' ? 8 : 5;
        const stepMs = Math.round((kind === 'image' ? 24 : 18) / REBUILD_SPEED);

        for (let s = 1; s <= steps; s++) {
          if (runIdRef.current !== myRunId) return;
          const t = s / steps;
          const eased = 1 - Math.pow(1 - t, 3);
          const liveRect = el.getBoundingClientRect();

          const curW = Math.max(10, Math.round(liveRect.width * eased));
          const curH =
            kind === 'text'
              ? Math.max(14, Math.round(liveRect.height))
              : Math.max(10, Math.round(liveRect.height * eased));

          const cursorX = liveRect.left + curW;
          const cursorY =
            kind === 'text'
              ? liveRect.top + liveRect.height * 0.55
              : liveRect.top + curH;

          arrowsRef.current = arrowsRef.current.map((a, idx) =>
            idx === leadArrowIdx ? { ...a, targetX: cursorX, targetY: cursorY } : a
          );

          activeBoxesRef.current.set(workerId, {
            id: workerId,
            left: liveRect.left,
            top: liveRect.top,
            width: curW,
            height: curH,
            kind,
            caretX: kind === 'text' ? liveRect.left + curW : undefined,
            caretY: kind === 'text' ? liveRect.top : undefined,
            caretHeight: kind === 'text' ? liveRect.height : undefined,
          });
          syncBoxes();

          if (kind === 'text') {
            el.removeAttribute('data-swarm-pending');
            el.setAttribute('data-swarm-revealed', 'true');
            el.style.clipPath = `inset(0 ${Math.round((1 - eased) * 100)}% 0 0)`;
            if (s % 2 === 1) swarmAudio.playTypeTick();
          } else if (kind === 'image') {
            el.removeAttribute('data-swarm-pending');
            el.setAttribute('data-swarm-revealed', 'true');
            el.style.clipPath = `inset(0 0 ${Math.round((1 - eased) * 100)}% 0)`;
          }

          await sleep(stepMs);
        }

        if (runIdRef.current !== myRunId) return;

        el.style.transition = 'opacity 140ms ease-out';
        el.removeAttribute('data-swarm-pending');
        el.setAttribute('data-swarm-revealed', 'true');
        el.style.clipPath = '';
        targetStates[myIndex] = 'done';
        activeBoxesRef.current.delete(workerId);
        syncBoxes();

        completedCount += 1;
        swarmAudio.playLandNote(completedCount);
      }
    };

    await Promise.all(
      Array.from({ length: WORKER_LANES }, (_, workerId) => runWorker(workerId))
    );

    if (runIdRef.current !== myRunId) return;

    // Whole page scrolled down and rebuilt: fade arrows off screen cleanly
    activeBoxesRef.current.clear();
    setActiveBoxes([]);
    swarmAudio.playCompleteChord();
    phaseRef.current = 'fading';
    setPhase('fading');

    await sleep(450);
    if (runIdRef.current !== myRunId) return;

    phaseRef.current = 'idle';
    setPhase('idle');
    restoreAllElements();
  }, [restoreAllElements]);

  // Auto-start the scroll-driven arrow swarm on page load (respecting reduced-motion)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const timer = window.setTimeout(() => {
      void startSwarmRebuild();
    }, 120);

    return () => {
      window.clearTimeout(timer);
      exitSwarm();
    };
  }, [exitSwarm, startSwarmRebuild]);

  if (phase === 'idle') return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-50 overflow-hidden transition-opacity duration-400 ${
        phase === 'fading' ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Parallel Crimson Selection Boxes, Dimension Badges & Text Carets */}
      {phase === 'building' &&
        activeBoxes
          .filter(
            (box) =>
              box.top < window.innerHeight + 80 &&
              box.top + box.height > -80
          )
          .map((box) => (
            <div key={box.id}>
              {box.id === 0 && (
                <>
                  <div
                    style={{ top: box.top }}
                    className="fixed left-0 right-0 h-[1px] bg-[#D7192D]/35"
                  />
                  <div
                    style={{ left: box.left }}
                    className="fixed bottom-0 top-0 w-[1px] bg-[#D7192D]/35"
                  />
                </>
              )}

              {/* Selection Box */}
              <div
                style={{
                  left: box.left,
                  top: box.top,
                  width: box.width,
                  height: box.height,
                }}
                className="fixed border border-[#D7192D] bg-[#D7192D]/[0.06]"
              >
                <span className="absolute -left-1 -top-1 h-1.5 w-1.5 bg-[#D7192D]" />
                <span className="absolute -right-1 -top-1 h-1.5 w-1.5 bg-[#D7192D]" />
                <span className="absolute -bottom-1 -left-1 h-1.5 w-1.5 bg-[#D7192D]" />
                <span className="absolute -bottom-1 -right-1 h-1.5 w-1.5 bg-[#D7192D]" />

                <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 bg-[#D7192D] px-1.5 py-0.5 font-mono text-[9px] font-semibold leading-none tabular-nums text-[#F5F5F5] whitespace-nowrap">
                  {box.width} &times; {box.height}
                </span>
              </div>

              {/* I-Beam Typing Caret */}
              {box.kind === 'text' &&
                box.caretX !== undefined &&
                box.caretY !== undefined &&
                box.caretHeight !== undefined && (
                  <div
                    style={{
                      left: box.caretX,
                      top: box.caretY,
                      height: Math.max(16, box.caretHeight * 0.85),
                    }}
                    className="fixed w-[2px] bg-[#D7192D] shadow-[0_0_8px_#D7192D]"
                  />
                )}
            </div>
          ))}

      {/* Black & Red Arrowheads */}
      {arrows.map((arrow) => (
        <div
          key={arrow.id}
          style={{
            transform: `translate3d(${arrow.x}px, ${arrow.y}px, 0) rotate(${arrow.angle}deg) scale(${arrow.scale})`,
          }}
          className="fixed left-0 top-0 will-change-transform"
        >
          <svg
            width="17"
            height="20"
            viewBox="0 0 17 20"
            fill="none"
            className="drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
          >
            <path
              d="M1.5 1.5L6.2 17.5L9.1 10.6L15.8 7.8L1.5 1.5Z"
              fill={arrow.fill}
              stroke={arrow.stroke}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      ))}
    </div>
  );
}
