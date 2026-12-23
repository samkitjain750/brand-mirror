import { createContext, useContext, useState, type ReactNode } from 'react';
import { RequestDemoModal } from './RequestDemoModal';

type LandingDemoContextValue = {
  openRequestDemo: () => void;
};

const LandingDemoContext = createContext<LandingDemoContextValue | null>(null);

export function LandingDemoProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <LandingDemoContext.Provider value={{ openRequestDemo: () => setOpen(true) }}>
      {children}
      <RequestDemoModal open={open} onOpenChange={setOpen} />
    </LandingDemoContext.Provider>
  );
}

export function useLandingDemo() {
  const ctx = useContext(LandingDemoContext);
  if (!ctx) {
    throw new Error('useLandingDemo must be used within LandingDemoProvider');
  }
  return ctx;
}

/** Safe hook for optional usage outside provider */
export function useLandingDemoOptional() {
  return useContext(LandingDemoContext);
}
