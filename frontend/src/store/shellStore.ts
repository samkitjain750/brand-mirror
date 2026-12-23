import { create } from 'zustand';

interface ShellState {
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  globalSearchQuery: string;
  toggleSidebar: () => void;
  setMobileNavOpen: (open: boolean) => void;
  setGlobalSearchQuery: (query: string) => void;
  resetGlobalSearch: () => void;
}

export const useShellStore = create<ShellState>((set) => ({
  sidebarCollapsed: false,
  mobileNavOpen: false,
  globalSearchQuery: '',
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
  setGlobalSearchQuery: (globalSearchQuery) => set({ globalSearchQuery }),
  resetGlobalSearch: () => set({ globalSearchQuery: '' }),
}));
