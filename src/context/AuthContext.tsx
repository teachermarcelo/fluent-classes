import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  ApiError,
  apiRequest,
  getCachedDashboard,
  getCachedModuleOrders,
  getSavedLastRoute,
  getStoredToken,
  getStoredViewAsStudent,
  getVaultCustomLessons,
  mergeCustomLessonSources,
  setCachedDashboard,
  setCachedModuleOrders,
  setSavedLastRoute,
  setStoredToken,
  setStoredViewAsStudent,
} from '../lib/api';
import {
  auth,
  fetchPublishedCustomLessonsFromFirestore,
  googleProvider,
  subscribeUserProfile,
  syncDashboardToFirestore,
} from '../lib/firebase';
import type { DashboardPayload, LessonSeed, UserProfile } from '../types/lms';

const AUTH_ONLY_PATHS = new Set(['/login', '/register', '/forgot-password', '/admin-login']);

function isAuthOnlyPath(routeStr: string): boolean {
  const clean = routeStr.split('?')[0].replace(/\/+$/, '') || '/';
  return AUTH_ONLY_PATHS.has(clean);
}

const SCROLL_SESSION_KEY = 'fluent_immersion_scroll_positions';

function readStoredScrollPositions(): Record<string, number> {
  try {
    const raw = sessionStorage.getItem(SCROLL_SESSION_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function writeStoredScrollPosition(key: string, y: number) {
  try {
    const current = readStoredScrollPositions();
    current[key] = Math.max(0, Math.round(y));
    const entries = Object.entries(current).slice(-60);
    sessionStorage.setItem(SCROLL_SESSION_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // ignore storage errors
  }
}

function getInitialRoute(): string {
  const browserRoute = `${window.location.pathname}${window.location.search}` || '/';
  const hasSession = Boolean(getStoredToken());
  if (!hasSession) return browserRoute;

  const cleanBrowser = browserRoute.split('?')[0].replace(/\/+$/, '') || '/';
  // If reloading at root "/" (common in iframe reloads) and the user was on a specific inner page,
  // restore them seamlessly to the exact page they were viewing.
  if (cleanBrowser === '/') {
    const saved = getSavedLastRoute();
    if (saved && saved !== '/' && !isAuthOnlyPath(saved)) {
      try {
        window.history.replaceState(window.history.state || {}, '', saved);
      } catch {
        // ignore history errors
      }
      return saved;
    }
  }
  return browserRoute;
}

interface AuthContextValue {
  route: string;
  navigate: (to: string) => void;
  goBack: (fallbackRoute?: string) => void;
  token: string | null;
  firebaseUser: User | null;
  isFirebaseSynced: boolean;
  dashboard: DashboardPayload | null;
  profile: UserProfile | null;
  customLessons: LessonSeed[];
  moduleOrders: Record<string, string[]>;
  loading: boolean;
  isRealAdmin: boolean;
  viewAsStudent: boolean;
  studentPreviewSubscribed: boolean;
  hasFullAccess: boolean;
  checkoutBusy: boolean;
  setViewAsStudent: (value: boolean) => void;
  setStudentPreviewSubscribed: (value: boolean) => void;
  startDirectCheckout: (payerEmailOverride?: string, paymentMode?: 'checkout_pro' | 'recurring') => Promise<void>;
  refreshDashboard: () => Promise<void>;
  refreshCustomLessons: () => Promise<void>;
  loginWithGoogle: (nextOverride?: string | null) => Promise<UserProfile>;
  login: (email: string, password: string, nextOverride?: string | null) => Promise<UserProfile>;
  register: (fullName: string, email: string, password: string, nextOverride?: string | null) => Promise<UserProfile>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<string>(() => getInitialRoute());
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isFirebaseAuthReady, setIsFirebaseAuthReady] = useState<boolean>(false);
  const [isFirebaseSynced, setIsFirebaseSynced] = useState<boolean>(false);
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(() =>
    getStoredToken() ? getCachedDashboard() : null
  );
  const [customLessons, setCustomLessons] = useState<LessonSeed[]>(() =>
    mergeCustomLessonSources([getVaultCustomLessons()], false)
  );
  const [moduleOrders, setModuleOrders] = useState<Record<string, string[]>>(() => getCachedModuleOrders());
  const [loading, setLoading] = useState<boolean>(() => {
    const hasTok = Boolean(getStoredToken());
    const hasCache = Boolean(getCachedDashboard());
    return hasTok && !hasCache;
  });
  const [viewAsStudent, setViewAsStudentState] = useState<boolean>(() => getStoredViewAsStudent().active);
  const [studentPreviewSubscribed, setStudentPreviewSubscribedState] = useState<boolean>(
    () => getStoredViewAsStudent().subscribed
  );
  const [checkoutBusy, setCheckoutBusy] = useState<boolean>(false);

  const scrollByStateKeyRef = useRef<Map<string, number>>(new Map(Object.entries(readStoredScrollPositions())));
  const activeStateKeyRef = useRef<string>('');

  const getCurrentHistoryKey = useCallback((fallbackRoute?: string) => {
    const st = window.history.state as { fiStateKey?: string } | null;
    if (st?.fiStateKey) return st.fiStateKey;
    return `route:${fallbackRoute || `${window.location.pathname}${window.location.search}` || '/'}`;
  }, []);

  const saveCurrentScroll = useCallback(
    (explicitRoute?: string) => {
      const y = window.scrollY || 0;
      const stateKey = activeStateKeyRef.current || getCurrentHistoryKey(explicitRoute);
      const routeKey = `route:${explicitRoute || `${window.location.pathname}${window.location.search}` || '/'}`;
      scrollByStateKeyRef.current.set(stateKey, y);
      scrollByStateKeyRef.current.set(routeKey, y);
      writeStoredScrollPosition(stateKey, y);
      writeStoredScrollPosition(routeKey, y);
    },
    [getCurrentHistoryKey]
  );

  // Initialize manual scroll restoration and track active scroll position continuously
  useEffect(() => {
    try {
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
      }
      const existing = (window.history.state || {}) as { fiStateKey?: string; fiInternal?: boolean };
      if (!existing.fiStateKey) {
        const initKey = `fi_${Date.now()}_init`;
        window.history.replaceState(
          { ...existing, fiStateKey: initKey },
          '',
          `${window.location.pathname}${window.location.search}`
        );
        activeStateKeyRef.current = initKey;
      } else {
        activeStateKeyRef.current = existing.fiStateKey;
      }
    } catch {
      // ignore history errors
    }

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        saveCurrentScroll();
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [saveCurrentScroll]);

  const navigate = useCallback(
    (to: string) => {
      const current = `${window.location.pathname}${window.location.search}`;
      saveCurrentScroll(current);

      if (to !== current) {
        const nextKey = `fi_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        activeStateKeyRef.current = nextKey;
        try {
          window.history.pushState({ fiStateKey: nextKey, fiInternal: true }, '', to);
        } catch {
          // ignore history errors
        }
        window.scrollTo({ top: 0, behavior: 'auto' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      setRoute(to);
      if (getStoredToken() && !isAuthOnlyPath(to)) {
        setSavedLastRoute(to);
      }
    },
    [saveCurrentScroll]
  );

  const goBack = useCallback(
    (fallbackRoute = '/dashboard') => {
      saveCurrentScroll();
      const st = window.history.state as { fiInternal?: boolean } | null;
      if (st?.fiInternal && window.history.length > 1) {
        window.history.back();
        return;
      }
      navigate(fallbackRoute);
    },
    [navigate, saveCurrentScroll]
  );

  useEffect(() => {
    const onPop = (ev: PopStateEvent) => {
      const nextRoute = `${window.location.pathname}${window.location.search}` || '/';
      const st = (ev.state || {}) as { fiStateKey?: string };
      const stateKey = st.fiStateKey || `route:${nextRoute}`;
      activeStateKeyRef.current = stateKey;

      const savedY =
        scrollByStateKeyRef.current.get(stateKey) ??
        scrollByStateKeyRef.current.get(`route:${nextRoute}`) ??
        readStoredScrollPositions()[stateKey] ??
        readStoredScrollPositions()[`route:${nextRoute}`] ??
        0;

      setRoute(nextRoute);
      if (getStoredToken() && !isAuthOnlyPath(nextRoute)) {
        setSavedLastRoute(nextRoute);
      }

      // Restore exact scroll offset once the target screen mounts
      const restore = () => window.scrollTo({ top: savedY, behavior: 'auto' });
      window.requestAnimationFrame(() => {
        restore();
        window.setTimeout(restore, 60);
      });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Persist current route whenever the logged-in user stays on or reloads an authenticated page
  useEffect(() => {
    if (token && route && !isAuthOnlyPath(route)) {
      setSavedLastRoute(route);
    }
  }, [token, route]);

  // Keep session synchronized across tabs (only signs out if another tab explicitly cleared token)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'fluent_immersion_session_token') {
        const nextTok = getStoredToken();
        setToken(nextTok);
        if (!nextTok) {
          setDashboard(null);
          setViewAsStudentState(false);
          setStudentPreviewSubscribedState(false);
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setIsFirebaseAuthReady(true);
      if (!user) {
        setIsFirebaseSynced(false);
      }
    });
    return () => unsubscribe();
  }, []);

  const refreshCustomLessons = useCallback(async () => {
    const [apiRes, cloudLessons] = await Promise.all([
      apiRequest<{ lessons: LessonSeed[]; moduleOrders?: Record<string, string[]> }>('/api/custom-lessons', { token: null })
        .then((d) => {
          if (d.moduleOrders && typeof d.moduleOrders === 'object') {
            setModuleOrders(d.moduleOrders);
            setCachedModuleOrders(d.moduleOrders);
          }
          return d.lessons || [];
        })
        .catch(() => [] as LessonSeed[]),
      fetchPublishedCustomLessonsFromFirestore().catch(() => [] as LessonSeed[]),
    ]);
    const vaultPublished = getVaultCustomLessons();
    const merged = mergeCustomLessonSources([vaultPublished, apiRes, cloudLessons], false);
    setCustomLessons(merged);
  }, []);

  const refreshDashboard = useCallback(async () => {
    const activeToken = getStoredToken();
    if (!activeToken) {
      setCachedDashboard(null);
      setDashboard(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest<DashboardPayload>('/api/dashboard', { token: activeToken });
      setDashboard(data);
      setCachedDashboard(data);
      if (data.adminSettings?.moduleOrders) {
        setModuleOrders(data.adminSettings.moduleOrders);
        setCachedModuleOrders(data.adminSettings.moduleOrders);
      }
    } catch (err) {
      // Only clear the session if the server explicitly rejected the token (401/403).
      // Transient network hiccups or server restarts must NOT log the user out!
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setStoredToken(null);
        setCachedDashboard(null);
        setSavedLastRoute(null);
        setStoredViewAsStudent(false, false);
        setToken(null);
        setDashboard(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCustomLessons();
    refreshDashboard();
  }, [refreshCustomLessons, refreshDashboard]);

  // Keep authenticated Firebase user's profile and progress synchronized with Cloud Firestore
  useEffect(() => {
    if (!isFirebaseAuthReady || !firebaseUser || !firebaseUser.emailVerified || !dashboard) {
      return;
    }

    let cancelled = false;
    let unsubscribeProfile: (() => void) | null = null;

    const runSync = async () => {
      try {
        await syncDashboardToFirestore(firebaseUser.uid, dashboard);
        if (!cancelled) {
          setIsFirebaseSynced(true);
          unsubscribeProfile = subscribeUserProfile(firebaseUser.uid, (docData) => {
            if (docData && !cancelled) {
              setIsFirebaseSynced(true);
            }
          });
        }
      } catch (err) {
        console.error('Firestore sync error:', err);
      }
    };

    void runSync();

    return () => {
      cancelled = true;
      if (unsubscribeProfile) {
        unsubscribeProfile();
      }
    };
  }, [isFirebaseAuthReady, firebaseUser, dashboard]);

  const profile = dashboard?.profile || null;
  const isRealAdmin = profile?.role === 'admin';

  const hasFullAccess = (() => {
    if (!profile) return false;
    if (isRealAdmin) {
      return viewAsStudent ? studentPreviewSubscribed : true;
    }
    const subStatus = dashboard?.subscription?.status;
    return subStatus === 'active' || subStatus === 'authorized';
  })();

  const setStudentPreviewSubscribed = useCallback(
    (value: boolean) => {
      setStudentPreviewSubscribedState(value);
      setStoredViewAsStudent(viewAsStudent, value);
    },
    [viewAsStudent]
  );

  const setViewAsStudent = useCallback(
    (value: boolean) => {
      setViewAsStudentState(value);
      setStudentPreviewSubscribedState(false);
      setStoredViewAsStudent(value, false);
      if (value) {
        navigate('/dashboard');
      } else {
        navigate('/admin');
      }
    },
    [navigate]
  );

  const startDirectCheckout = useCallback(
    async (payerEmailOverride?: string, paymentMode: 'checkout_pro' | 'recurring' = 'checkout_pro') => {
      const activeToken = getStoredToken();
      if (!activeToken || !profile) {
        navigate('/register?next=checkout');
        return;
      }

      setCheckoutBusy(true);
      try {
        const res = await apiRequest<{ checkoutUrl: string }>('/api/subscriptions/checkout', {
          method: 'POST',
          token: activeToken,
          body: {
            payerEmail: (payerEmailOverride || profile.email || '').trim().toLowerCase(),
            paymentMode,
          },
        });
        if (res.checkoutUrl && /^https?:\/\//i.test(res.checkoutUrl)) {
          window.location.assign(res.checkoutUrl);
          return;
        }
        navigate('/subscription');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Não foi possível abrir o checkout agora.';
        navigate(`/subscription?checkoutError=${encodeURIComponent(msg)}`);
      } finally {
        setCheckoutBusy(false);
      }
    },
    [navigate, profile]
  );

  const resolvePostAuthRoute = (userProfile: UserProfile, nextOverride?: string | null) => {
    const queryNext = new URLSearchParams(window.location.search).get('next');
    const targetNext = nextOverride ?? queryNext;
    if (targetNext === 'checkout') {
      return '/checkout';
    }
    // If the user was already on a specific protected page (e.g. /lesson/a1-m1-l1) when prompted to log in,
    // keep them right on that exact page!
    const currentPath = `${window.location.pathname}${window.location.search}`;
    const cleanCurrent = currentPath.split('?')[0].replace(/\/+$/, '') || '/';
    if (cleanCurrent !== '/' && !isAuthOnlyPath(cleanCurrent)) {
      if (cleanCurrent.startsWith('/admin') && userProfile.role !== 'admin') {
        return '/dashboard';
      }
      return currentPath;
    }
    if (userProfile.role === 'admin') {
      return '/admin';
    }
    return '/dashboard';
  };

  const loginWithGoogle = useCallback(
    async (nextOverride?: string | null) => {
      const credential = await signInWithPopup(auth, googleProvider);
      const idToken = await credential.user.getIdToken();

      const res = await apiRequest<{ token: string; profile: UserProfile }>('/api/auth/firebase-google', {
        method: 'POST',
        body: { idToken },
        token: null,
      });

      setStoredToken(res.token);
      setToken(res.token);
      setViewAsStudentState(false);
      setStudentPreviewSubscribedState(false);
      setStoredViewAsStudent(false, false);
      await refreshDashboard();
      navigate(resolvePostAuthRoute(res.profile, nextOverride));
      return res.profile;
    },
    [navigate, refreshDashboard]
  );

  const login = useCallback(
    async (email: string, password: string, nextOverride?: string | null) => {
      const res = await apiRequest<{ token: string; profile: UserProfile }>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
        token: null,
      });
      setStoredToken(res.token);
      setToken(res.token);
      setViewAsStudentState(false);
      setStudentPreviewSubscribedState(false);
      setStoredViewAsStudent(false, false);
      await refreshDashboard();
      navigate(resolvePostAuthRoute(res.profile, nextOverride));
      return res.profile;
    },
    [navigate, refreshDashboard]
  );

  const register = useCallback(
    async (fullName: string, email: string, password: string, nextOverride?: string | null) => {
      const res = await apiRequest<{ token: string; profile: UserProfile }>('/api/auth/register', {
        method: 'POST',
        body: { fullName, email, password },
        token: null,
      });
      setStoredToken(res.token);
      setToken(res.token);
      setViewAsStudentState(false);
      setStudentPreviewSubscribedState(false);
      setStoredViewAsStudent(false, false);
      await refreshDashboard();
      navigate(resolvePostAuthRoute(res.profile, nextOverride));
      return res.profile;
    },
    [navigate, refreshDashboard]
  );

  const logout = useCallback(() => {
    void signOut(auth).catch(() => {});
    setStoredToken(null);
    setCachedDashboard(null);
    setSavedLastRoute(null);
    setStoredViewAsStudent(false, false);
    try {
      localStorage.removeItem('fluent_immersion_admin_tab');
      localStorage.removeItem('fluent_immersion_admin_subtab');
    } catch {
      // ignore storage errors
    }
    setToken(null);
    setDashboard(null);
    setViewAsStudentState(false);
    setStudentPreviewSubscribedState(false);
    setIsFirebaseSynced(false);
    navigate('/');
  }, [navigate]);

  return (
    <AuthContext.Provider
      value={{
        route,
        navigate,
        goBack,
        token,
        firebaseUser,
        isFirebaseSynced,
        dashboard,
        profile,
        customLessons,
        moduleOrders,
        loading,
        isRealAdmin,
        viewAsStudent,
        studentPreviewSubscribed,
        hasFullAccess,
        checkoutBusy,
        setViewAsStudent,
        setStudentPreviewSubscribed,
        startDirectCheckout,
        refreshDashboard,
        refreshCustomLessons,
        loginWithGoogle,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}
