import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { apiRequest, getStoredToken, setStoredToken } from '../lib/api';
import {
  auth,
  googleProvider,
  subscribeUserProfile,
  syncDashboardToFirestore,
} from '../lib/firebase';
import type { DashboardPayload, LessonSeed, UserProfile } from '../types/lms';

interface AuthContextValue {
  route: string;
  navigate: (to: string) => void;
  token: string | null;
  firebaseUser: User | null;
  isFirebaseSynced: boolean;
  dashboard: DashboardPayload | null;
  profile: UserProfile | null;
  customLessons: LessonSeed[];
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
  const [route, setRoute] = useState<string>(
    () => `${window.location.pathname}${window.location.search}` || '/'
  );
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isFirebaseAuthReady, setIsFirebaseAuthReady] = useState<boolean>(false);
  const [isFirebaseSynced, setIsFirebaseSynced] = useState<boolean>(false);
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [customLessons, setCustomLessons] = useState<LessonSeed[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [viewAsStudent, setViewAsStudentState] = useState<boolean>(false);
  const [studentPreviewSubscribed, setStudentPreviewSubscribed] = useState<boolean>(false);
  const [checkoutBusy, setCheckoutBusy] = useState<boolean>(false);

  const navigate = useCallback((to: string) => {
    const current = `${window.location.pathname}${window.location.search}`;
    if (to !== current) {
      window.history.pushState({}, '', to);
    }
    setRoute(to);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(`${window.location.pathname}${window.location.search}` || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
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
    try {
      const data = await apiRequest<{ lessons: LessonSeed[] }>('/api/custom-lessons', { token: null });
      setCustomLessons(data.lessons || []);
    } catch {
      // ignore if offline
    }
  }, []);

  const refreshDashboard = useCallback(async () => {
    const activeToken = getStoredToken();
    if (!activeToken) {
      setDashboard(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest<DashboardPayload>('/api/dashboard', { token: activeToken });
      setDashboard(data);
    } catch {
      setStoredToken(null);
      setToken(null);
      setDashboard(null);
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

  const setViewAsStudent = useCallback(
    (value: boolean) => {
      setViewAsStudentState(value);
      if (value) {
        setStudentPreviewSubscribed(false);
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
      await refreshDashboard();
      navigate(resolvePostAuthRoute(res.profile, nextOverride));
      return res.profile;
    },
    [navigate, refreshDashboard]
  );

  const logout = useCallback(() => {
    void signOut(auth).catch(() => {});
    setStoredToken(null);
    setToken(null);
    setDashboard(null);
    setViewAsStudentState(false);
    setStudentPreviewSubscribed(false);
    setIsFirebaseSynced(false);
    navigate('/');
  }, [navigate]);

  return (
    <AuthContext.Provider
      value={{
        route,
        navigate,
        token,
        firebaseUser,
        isFirebaseSynced,
        dashboard,
        profile,
        customLessons,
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
