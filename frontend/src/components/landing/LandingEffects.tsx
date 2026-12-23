import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';

const PARTICLE_COUNT = 28;

function useParticles() {
  return useMemo(
    () =>
      Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
        id: i,
        left: `${(i * 37 + 11) % 100}%`,
        size: 2 + (i % 4),
        duration: 14 + (i % 10),
        delay: (i % 12) * 0.8,
      })),
    [],
  );
}

export function LandingParticles() {
  const particles = useParticles();

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {particles.map((p) => (
        <span
          key={p.id}
          className="landing-particle"
          style={{
            left: p.left,
            bottom: '-4%',
            width: p.size,
            height: p.size,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

export function LandingMouseGlow() {
  const [pos, setPos] = useState({ x: 50, y: 30 });

  const onMove = useCallback((e: MouseEvent) => {
    setPos({
      x: (e.clientX / window.innerWidth) * 100,
      y: (e.clientY / window.innerHeight) * 100,
    });
  }, []);

  useEffect(() => {
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [onMove]);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-300"
      aria-hidden
      style={{
        background: `radial-gradient(600px circle at ${pos.x}% ${pos.y}%, rgba(47,125,255,0.12), transparent 42%)`,
      }}
    />
  );
}

export function LandingBackground() {
  return (
    <>
      <div className="landing-mesh pointer-events-none absolute inset-0" aria-hidden />
      <div className="landing-grid pointer-events-none absolute inset-0" aria-hidden />
      <div className="landing-mirror-shine pointer-events-none absolute inset-0 opacity-60" aria-hidden />
      <motion.div
        aria-hidden
        className="landing-glow-orb pointer-events-none absolute -left-32 top-20 h-96 w-96 rounded-full bg-[#2F7DFF]/25"
        animate={{ opacity: [0.4, 0.65, 0.4] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden
        className="landing-glow-orb pointer-events-none absolute -right-24 bottom-32 h-80 w-80 rounded-full bg-[#7B4DFF]/20"
        animate={{ opacity: [0.35, 0.55, 0.35] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
      />
      <LandingParticles />
      <LandingMouseGlow />
    </>
  );
}
