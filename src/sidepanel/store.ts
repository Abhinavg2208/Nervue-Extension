import { create } from 'zustand';
import type { TailorResult } from '../shared/tailor';

interface AppState {
  resumeText: string;
  resumeName: string;
  setResume: (text: string, name: string) => void;

  jdText: string;
  jdTitle: string;
  jdHash: string;
  setJD: (text: string, title: string, hash: string) => void;

  isLoading: boolean;
  tailorResult: TailorResult | null;
  setLoading: (v: boolean) => void;
  setTailorResult: (r: TailorResult) => void;

  isRetailoring: boolean;
  setRetailoring: (v: boolean) => void;
  updateResult: (r: TailorResult) => void;

  error: string | null;
  setError: (e: string | null) => void;

  screen: 'upload' | 'preview' | 'loading' | 'results';
  setScreen: (s: AppState['screen']) => void;

  showResume: boolean;
  setShowResume: (v: boolean) => void;
}

export const useStore = create<AppState>((set) => ({
  resumeText: '', resumeName: '',
  setResume: (text, name) => set({ resumeText: text, resumeName: name, screen: 'preview' }),

  jdText: '', jdTitle: '', jdHash: '',
  setJD: (text, title, hash) => set((s) => ({
    jdText: text, jdTitle: title, jdHash: hash,
    screen: (s.screen === 'results' || s.screen === 'loading') ? s.screen : 'preview',
    error: null,
  })),

  isLoading: false, tailorResult: null,
  setLoading: (v) => set({ isLoading: v, error: null }),
  setTailorResult: (r) => set({ tailorResult: r, isLoading: false, screen: 'results' }),

  isRetailoring: false,
  setRetailoring: (v) => set({ isRetailoring: v }),
  updateResult: (r) => set({ tailorResult: r, isRetailoring: false }),

  error: null,
  setError: (e) => set({ error: e, isLoading: false, isRetailoring: false }),

  screen: 'upload',
  setScreen: (s) => set({ screen: s }),

  showResume: false,
  setShowResume: (v) => set({ showResume: v }),
}));
