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
  refreshDashboard: () => Promise<void>;
  refreshCustomLessons: () => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<string>(() => window.location.pathname || '/');
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isFirebaseAuthReady, setIsFirebaseAuthReady] = useState<boolean>(false);
  const [isFirebaseSynced, setIsFirebaseSynced] = useState<boolean>(false);
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [customLessons, setCustomLessons] = useState<LessonSeed[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const navigate = useCallback((to: string) => {
    if (to !== window.location.pathname) {
      window.history.pushState({}, '', to);
    }
    setRoute(to);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(window.location.pathname || '/');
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

  const loginWithGoogle = useCallback(async () => {
    const credential = await signInWithPopup(auth, googleProvider);
    const idToken = await credential.user.getIdToken();

    const res = await apiRequest<{ token: string; profile: UserProfile }>('/api/auth/firebase-google', {
      method: 'POST',
      body: { idToken },
      token: null,
    });

    setStoredToken(res.token);
    setToken(res.token);
    await refreshDashboard();
    navigate(res.profile.role === 'admin' ? '/admin' : '/dashboard');
  }, [navigate, refreshDashboard]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await apiRequest<{ token: string; profile: UserProfile }>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
        token: null,
      });
      setStoredToken(res.token);
      setToken(res.token);
      await refreshDashboard();
      navigate(res.profile.role === 'admin' ? '/admin' : '/dashboard');
    },
    [navigate, refreshDashboard]
  );

  const register = useCallback(
    async (fullName: string, email: string, password: string) => {
      const res = await apiRequest<{ token: string; profile: UserProfile }>('/api/auth/register', {
        method: 'POST',
        body: { fullName, email, password },
        token: null,
      });
      setStoredToken(res.token);
      setToken(res.token);
      await refreshDashboard();
      navigate('/dashboard');
    },
    [navigate, refreshDashboard]
  );

  const logout = useCallback(() => {
    void signOut(auth).catch(() => {});
    setStoredToken(null);
    setToken(null);
    setDashboard(null);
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
        profile: dashboard?.profile || null,
        customLessons,
        loading,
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
