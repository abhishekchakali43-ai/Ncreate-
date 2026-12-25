import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase.ts';
import type { UserPreferences } from '../db/schema.ts';

export interface WorkspacePlan {
  id: string;
  slug: string;
  name: string;
  audienceLabel: string;
  monthlyPriceInr: string;
  monthlyCredits: number;
  maxBrandVoices: number;
  features: string[];
  isPopular: boolean;
  razorpayPlanId?: string | null;
  isActive: boolean;
}

export interface WorkspaceProfile {
  id: string;
  uid: string;
  fullName: string;
  email: string;
  avatarUrl?: string | null;
  role: 'user' | 'admin' | string;
  preferences: UserPreferences;
  createdAt: string;
}

export interface WorkspaceSubscription {
  id: string;
  planId: string;
  status: string;
  currentPeriodStart: string;
  currentPeriodEnd?: string | null;
  cancelAtPeriodEnd: boolean;
  providerSubscriptionId?: string | null;
}

export interface HealthFlags {
  geminiConfigured: boolean;
  razorpayConfigured: boolean;
  razorpayMode: 'live' | 'test' | null;
  ttsConfigured: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export interface GeneratorPrefill {
  topic?: string;
  category?: string;
  language?: string;
  dialect?: string;
  durationSeconds?: number;
  tone?: string;
  audience?: string;
  hookStyle?: string;
  visualStyle?: string;
  platform?: string;
  additionalInstructions?: string;
  fictionMode?: boolean;
  factCheckingMode?: boolean;
}

interface AppContextValue {
  pathname: string;
  navigate: (to: string, options?: { replace?: boolean }) => void;
  firebaseUser: User | null;
  authReady: boolean;
  profile: WorkspaceProfile | null;
  plan: WorkspacePlan | null;
  subscription: WorkspaceSubscription | null;
  availableCredits: number;
  stats: { totalProjects: number; totalFavorites: number };
  generationConfig: { fullPackageCost: number; partialRegenCost: number; maintenanceMode: boolean };
  health: HealthFlags;
  workspaceLoading: boolean;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  setThemeMode: (mode: 'dark' | 'light') => void;
  signIn: () => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshWorkspace: () => Promise<void>;
  setAvailableCredits: (credits: number) => void;
  toast: (message: string, type?: ToastMessage['type']) => void;
  prefill: GeneratorPrefill | null;
  setPrefill: (p: GeneratorPrefill | null) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname || '/');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<WorkspaceProfile | null>(null);
  const [plan, setPlan] = useState<WorkspacePlan | null>(null);
  const [subscription, setSubscription] = useState<WorkspaceSubscription | null>(null);
  const [availableCredits, setAvailableCredits] = useState(0);
  const [stats, setStats] = useState({ totalProjects: 0, totalFavorites: 0 });
  const [generationConfig, setGenerationConfig] = useState({
    fullPackageCost: 1,
    partialRegenCost: 0,
    maintenanceMode: false,
  });
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [health, setHealth] = useState<HealthFlags>({
    geminiConfigured: true,
    razorpayConfigured: false,
    razorpayMode: null,
    ttsConfigured: false,
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [prefill, setPrefill] = useState<GeneratorPrefill | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('ncreate_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  const applyThemeClass = useCallback((mode: 'dark' | 'light') => {
    const root = document.documentElement;
    if (mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('ncreate_theme', mode);
  }, []);

  useEffect(() => {
    applyThemeClass(theme);
  }, [theme, applyThemeClass]);

  const setThemeMode = useCallback((mode: 'dark' | 'light') => {
    setTheme(mode);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const toast = useCallback((message: string, type: ToastMessage['type'] = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3800);
  }, []);

  const navigate = useCallback((to: string, options?: { replace?: boolean }) => {
    const normalized = to.startsWith('/') ? to : `/${to}`;
    if (options?.replace) {
      window.history.replaceState({}, '', normalized);
    } else {
      window.history.pushState({}, '', normalized);
    }
    setPathname(normalized.split('?')[0].split('#')[0] || '/');
    const hash = normalized.includes('#') ? normalized.split('#')[1] : '';
    if (hash) {
      window.setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setHealth({
            geminiConfigured: Boolean(data.geminiConfigured),
            razorpayConfigured: Boolean(data.razorpayConfigured),
            razorpayMode: data.razorpayMode ?? null,
            ttsConfigured: Boolean(data.ttsConfigured),
          });
        }
      })
      .catch(() => {});
  }, []);

  const refreshWorkspace = useCallback(async () => {
    if (!auth.currentUser) return;
    setWorkspaceLoading(true);
    try {
      const res = await authFetch('/api/me');
      if (res.ok) {
        const data = await res.json();
        setProfile(data.profile ?? null);
        setPlan(data.plan ?? null);
        setSubscription(data.subscription ?? null);
        setAvailableCredits(Number(data.availableCredits ?? 0));
        setStats(data.stats ?? { totalProjects: 0, totalFavorites: 0 });
        if (data.generationConfig) {
          setGenerationConfig(data.generationConfig);
        }
      }
    } catch (error) {
      console.error('Failed to refresh workspace:', error);
    } finally {
      setWorkspaceLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        setWorkspaceLoading(true);
        try {
          const res = await authFetch('/api/auth/sync', { method: 'POST' });
          if (res.ok) {
            const data = await res.json();
            setProfile(data.profile ?? null);
            setPlan(data.plan ?? null);
            setSubscription(data.subscription ?? null);
            setAvailableCredits(Number(data.availableCredits ?? 0));
            setStats(data.stats ?? { totalProjects: 0, totalFavorites: 0 });
          }
        } catch (err) {
          console.error('User sync failed:', err);
        } finally {
          setWorkspaceLoading(false);
        }
      } else {
        setProfile(null);
        setPlan(null);
        setSubscription(null);
        setAvailableCredits(0);
        setStats({ totalProjects: 0, totalFavorites: 0 });
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const signIn = useCallback(async () => {
    try {
      await signInWithGoogle();
      toast('Signed in successfully.', 'success');
    } catch (error: unknown) {
      const message =
        error instanceof Error && error.message.includes('popup-closed-by-user')
          ? 'Sign-in popup was closed.'
          : 'Could not complete Google Sign-In. Please try again.';
      toast(message, 'error');
      throw error;
    }
  }, [toast]);

  const signOutUser = useCallback(async () => {
    await logOut();
    toast('You have been signed out.', 'info');
    navigate('/');
  }, [navigate, toast]);

  return (
    <AppContext.Provider
      value={{
        pathname,
        navigate,
        firebaseUser,
        authReady,
        profile,
        plan,
        subscription,
        availableCredits,
        stats,
        generationConfig,
        health,
        workspaceLoading,
        theme,
        toggleTheme,
        setThemeMode,
        signIn,
        signOutUser,
        refreshWorkspace,
        setAvailableCredits,
        toast,
        prefill,
        setPrefill,
      }}
    >
      {children}
      {/* Toast Notifications */}
      <div
        aria-live="polite"
        className="no-print fixed right-4 bottom-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            className={`pointer-events-auto rounded-xl border px-4 py-3 text-sm font-medium shadow-lg transition-all ${
              item.type === 'success'
                ? 'bg-[#101019] dark:bg-[#151520] text-[#22C55E] border-[#22C55E]/30'
                : item.type === 'error'
                  ? 'bg-[#101019] dark:bg-[#151520] text-[#F87171] border-[#EF4444]/30'
                  : 'bg-[#101019] dark:bg-[#151520] text-white border-white/10'
            }`}
          >
            {item.message}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
