import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { LandingPage } from './pages/LandingPage';
import { AuthPages } from './pages/AuthPages';
import { StudentDashboard } from './pages/StudentDashboard';
import { CoursesCatalog } from './pages/CoursesCatalog';
import { LessonPlayer } from './pages/LessonPlayer';
import { SkillsLabs } from './pages/SkillsLabs';
import { AssessmentsPage } from './pages/AssessmentsPage';
import { CertificatesPage } from './pages/CertificatesPage';
import { KidsEnvironment } from './pages/KidsEnvironment';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { SubscriptionPage } from './pages/SubscriptionPage';
import { AccountSettingsPage } from './pages/AccountSettingsPage';
import { AdminCommandCenter } from './pages/AdminCommandCenter';
import { ErrorBoundary } from './components/ErrorBoundary';

function RouterView() {
  const { route, profile, loading, isRealAdmin } = useAuth();
  const cleanPath = route.split('?')[0].replace(/\/+$/, '') || '/';

  // Public Routes
  if (cleanPath === '/') return <LandingPage />;
  if (cleanPath === '/login' || cleanPath === '/register') {
    if (profile) {
      const queryNext = new URLSearchParams(window.location.search).get('next');
      if (queryNext === 'checkout') return <SubscriptionPage autoCheckout />;
      return isRealAdmin ? <AdminCommandCenter /> : <StudentDashboard />;
    }
    return <AuthPages mode={cleanPath === '/login' ? 'login' : 'register'} />;
  }
  if (cleanPath === '/forgot-password') return <AuthPages mode="forgot" />;
  if (cleanPath === '/admin-login') {
    if (profile && isRealAdmin) return <AdminCommandCenter />;
    return <AuthPages mode="admin" />;
  }
  if (cleanPath === '/verify') return <CertificatesPage publicMode />;
  if (cleanPath.startsWith('/verify/')) {
    return <CertificatesPage publicMode initialCode={decodeURIComponent(cleanPath.slice('/verify/'.length))} />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--fi-bg)] flex items-center justify-center text-[var(--fi-text-muted)] text-sm font-medium">
        Carregando FLUENT IMMERSION...
      </div>
    );
  }

  // Direct checkout route when unauthenticated -> register then auto-checkout
  if (!profile) {
    if (cleanPath === '/checkout') {
      return <AuthPages mode="register" defaultNext="checkout" />;
    }
    return <AuthPages mode="login" />;
  }

  if (cleanPath === '/dashboard') return <StudentDashboard />;
  if (cleanPath === '/courses') return <CoursesCatalog />;
  if (cleanPath.startsWith('/course/')) {
    return <CoursesCatalog slug={cleanPath.slice('/course/'.length)} />;
  }
  if (cleanPath.startsWith('/lesson/')) {
    return <LessonPlayer lessonId={cleanPath.slice('/lesson/'.length)} />;
  }
  if (cleanPath === '/labs/vocabulary') return <SkillsLabs lab="vocabulary" />;
  if (cleanPath === '/labs/listening') return <SkillsLabs lab="listening" />;
  if (cleanPath === '/labs/speaking') return <SkillsLabs lab="speaking" />;
  if (cleanPath === '/labs/writing') return <SkillsLabs lab="writing" />;
  if (cleanPath === '/exams') return <AssessmentsPage />;
  if (cleanPath === '/certificates') return <CertificatesPage />;
  if (cleanPath === '/kids') return <KidsEnvironment />;
  if (cleanPath === '/ai-assistant') return <AiAssistantPage />;
  if (cleanPath === '/checkout') return <SubscriptionPage autoCheckout />;
  if (cleanPath === '/subscription') return <SubscriptionPage />;
  if (cleanPath === '/payment/success') return <SubscriptionPage returnState="success" />;
  if (cleanPath === '/payment/pending') return <SubscriptionPage returnState="pending" />;
  if (cleanPath === '/settings') return <AccountSettingsPage />;
  if (cleanPath.startsWith('/admin')) {
    return isRealAdmin ? <AdminCommandCenter /> : <AuthPages mode="admin" />;
  }

  return <StudentDashboard />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <RouterView />
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
