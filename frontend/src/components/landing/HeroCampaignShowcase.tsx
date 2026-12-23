import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Check, Users } from 'lucide-react';
import { GlassCard } from './shared';
import { getBrandAssetSrc } from '@/design-system/brandAssets';
import { HERO_SHOWCASE_CARDS } from './landingVisuals';
import { useMediaQuery } from '@/hooks/useMediaQuery';

type PositionKey = 'front' | 'left' | 'right';

type CardPosition = {
  x: number;
  y: number;
  scale: number;
  opacity: number;
  zIndex: number;
  rotate: number;
};

const POSITIONS_DESKTOP: Record<PositionKey, CardPosition> = {
  front: {
    x: 0,
    y: 0,
    scale: 1,
    opacity: 1,
    zIndex: 30,
    rotate: 0,
  },
  left: {
    x: -150,
    y: 55,
    scale: 0.8,
    opacity: 0.65,
    zIndex: 10,
    rotate: -12,
  },
  right: {
    x: 150,
    y: 55,
    scale: 0.8,
    opacity: 0.65,
    zIndex: 15,
    rotate: 12,
  },
};

const POSITIONS_MOBILE: Record<PositionKey, CardPosition> = {
  front: {
    x: 0,
    y: 0,
    scale: 0.94,
    opacity: 1,
    zIndex: 30,
    rotate: 0,
  },
  left: {
    x: -64,
    y: 24,
    scale: 0.72,
    opacity: 0.5,
    zIndex: 10,
    rotate: -8,
  },
  right: {
    x: 64,
    y: 24,
    scale: 0.72,
    opacity: 0.5,
    zIndex: 15,
    rotate: 8,
  },
};

const INITIAL_ORDER: PositionKey[] = ['front', 'left', 'right'];

const CARDS = HERO_SHOWCASE_CARDS;

const ROTATE_MS = 3800;

const CREATIVE_ASPECT = 853 / 1278; // native PNG ratio (~2:3 portrait)

const CAROUSEL_TRANSITION = {
  duration: 1,
  ease: 'easeInOut' as const,
};

const DETAIL_TRANSITION = {
  duration: 0.55,
  ease: 'easeInOut' as const,
};

function rotateOrder(prev: PositionKey[]): PositionKey[] {
  return [prev[1], prev[2], prev[0]];
}

function ShowcaseCard({
  card,
  positionKey,
  positions,
}: {
  card: (typeof CARDS)[number];
  positionKey: PositionKey;
  positions: Record<PositionKey, CardPosition>;
}) {
  const position = positions[positionKey];
  const isFront = positionKey === 'front';

  return (
    <motion.div
      className="absolute left-1/2 top-1/2 w-[min(68vw,220px)] -translate-x-1/2 -translate-y-1/2 will-change-transform sm:w-[260px]"
      animate={{
        x: position.x,
        y: position.y,
        scale: position.scale,
        opacity: position.opacity,
        rotate: position.rotate,
      }}
      transition={CAROUSEL_TRANSITION}
      whileHover={isFront ? { scale: position.scale * 1.03 } : undefined}
      style={{ zIndex: position.zIndex }}
    >
      <div className="relative">
        <motion.div
          className="pointer-events-none absolute -inset-8 rounded-[2rem] bg-gradient-to-br from-[#2F7DFF]/35 via-[#7B4DFF]/25 to-[#5BE7FF]/15 blur-2xl"
          animate={{
            opacity: isFront ? 0.95 : 0.18,
            scale: isFront ? 1.04 : 0.94,
          }}
          transition={DETAIL_TRANSITION}
          aria-hidden
        />

        <motion.div
          animate={{
            boxShadow: isFront
              ? '0 28px 80px -12px rgba(47, 125, 255, 0.55), 0 16px 48px -16px rgba(123, 77, 255, 0.35), 0 8px 24px rgba(0, 0, 0, 0.45)'
              : '0 12px 32px -8px rgba(0, 0, 0, 0.35)',
          }}
          transition={DETAIL_TRANSITION}
          className="relative rounded-2xl"
        >
          <GlassCard className="relative overflow-hidden rounded-2xl p-0" hover={false}>
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{card.title}</p>
                <motion.span
                  className="mt-0.5 inline-flex rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-emerald-400"
                  animate={{ opacity: isFront ? 1 : 0, scale: isFront ? 1 : 0.92 }}
                  transition={DETAIL_TRANSITION}
                  style={{ pointerEvents: isFront ? 'auto' : 'none' }}
                >
                  Live
                </motion.span>
              </div>
              <img
                src={getBrandAssetSrc('logoWithName')}
                alt="Brand Mirror"
                className="h-10 w-auto max-w-[8.5rem] shrink-0 object-contain object-right sm:h-11"
              />
            </div>

            <div className="relative overflow-hidden bg-[#0B1730]">
              <img
                src={card.image}
                alt={card.title}
                draggable={false}
                loading="lazy"
                decoding="async"
                className="block w-full h-auto"
              />
              <motion.div
                className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#020B1E] via-[#020B1E]/75 to-transparent px-3 pb-3 pt-12"
                animate={{ opacity: isFront ? 1 : 0 }}
                transition={DETAIL_TRANSITION}
              >
                <p className="flex items-center gap-1.5 text-[10px] font-medium text-emerald-400">
                  <Check className="h-3 w-3" />
                  Auto-branded for retailers
                </p>
              </motion.div>
              <motion.div
                className="pointer-events-none absolute inset-0 bg-[#020B1E]/25"
                animate={{ opacity: isFront ? 0 : 0.35 }}
                transition={DETAIL_TRANSITION}
                aria-hidden
              />
            </div>

            <motion.div
              className="flex items-center justify-between border-t border-white/10 px-4 py-2.5 text-xs"
              animate={{ opacity: isFront ? 1 : 0 }}
              transition={DETAIL_TRANSITION}
              style={{ pointerEvents: isFront ? 'auto' : 'none' }}
            >
              <span className="flex items-center gap-1.5 text-slate-400">
                <Users className="h-3.5 w-3.5 text-[#5BE7FF]" />
                Applied to
              </span>
              <span className="font-semibold text-white">{card.retailers} retailers</span>
            </motion.div>
          </GlassCard>

          <div className="hero-showcase-reflection" aria-hidden />
        </motion.div>
      </div>
    </motion.div>
  );
}

export function HeroCampaignShowcase() {
  const [order, setOrder] = useState<PositionKey[]>(INITIAL_ORDER);
  const reduceMotion = useReducedMotion();
  const isMobile = useMediaQuery('(max-width: 640px)');
  const positions = isMobile ? POSITIONS_MOBILE : POSITIONS_DESKTOP;

  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setInterval(() => {
      setOrder(rotateOrder);
    }, ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  const sortedCards = useMemo(
    () =>
      CARDS.map((card, index) => ({
        card,
        positionKey: order[index],
        zIndex: positions[order[index]].zIndex,
      })).sort((a, b) => a.zIndex - b.zIndex),
    [order, positions],
  );

  return (
    <div className="relative mx-auto w-full max-w-md select-none">
      <div
        className="relative mx-auto flex w-full items-center justify-center"
        style={{ minHeight: `calc(min(68vw, 260px) / ${CREATIVE_ASPECT} + 7.5rem)` }}
      >
        <div
          className="pointer-events-none absolute h-64 w-64 rounded-full bg-purple-600/20 blur-[120px]"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute h-48 w-48 rounded-full bg-[#2F7DFF]/15 blur-[80px]"
          aria-hidden
        />

        <motion.svg
          viewBox="0 0 320 200"
          className="pointer-events-none absolute inset-x-0 top-[42%] h-[140px] w-full -translate-y-1/2 opacity-25"
          aria-hidden
        >
          <motion.g
            animate={reduceMotion ? undefined : { rotate: 360 }}
            transition={{ duration: 56, repeat: Infinity, ease: 'linear' }}
            style={{ transformOrigin: '160px 100px' }}
          >
            <ellipse
              cx="160"
              cy="100"
              rx="118"
              ry="52"
              fill="none"
              stroke="url(#hero-orbit-gradient)"
              strokeWidth="1"
              strokeDasharray="6 10"
            />
          </motion.g>
          <defs>
            <linearGradient id="hero-orbit-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2F7DFF" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#7B4DFF" stopOpacity="0.2" />
            </linearGradient>
          </defs>
        </motion.svg>

        <div
          className="pointer-events-none absolute inset-x-[8%] bottom-0 h-16 rounded-[100%] bg-gradient-to-t from-[#2F7DFF]/20 via-[#7B4DFF]/10 to-transparent blur-xl"
          aria-hidden
        />

        <div className="relative h-full w-full overflow-visible">
          {sortedCards.map(({ card, positionKey }) => (
            <ShowcaseCard key={card.id} card={card} positionKey={positionKey} positions={positions} />
          ))}
        </div>
      </div>

      <motion.p
        className="relative z-10 mx-auto mt-8 max-w-xs px-2 text-center text-sm leading-relaxed text-slate-400 sm:mt-12 sm:max-w-none"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.6 }}
      >
        One campaign,{' '}
        <span className="font-medium text-[#5BE7FF]">automatically branded</span> for every
        retailer.
      </motion.p>
    </div>
  );
}
