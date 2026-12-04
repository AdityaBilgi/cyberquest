import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from '@/context/AppContext';
import { useArcadePreferences } from '@/lib/preferences';
import { SpatialLayout } from '@/components/SpatialLayout';

const SplashScreen = lazy(() =>
  import('@/pages/SplashScreen').then((m) => ({ default: m.SplashScreen })),
);
const AuthPage = lazy(() => import('@/pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const ProfileSetupPage = lazy(() =>
  import('@/pages/ProfileSetupPage').then((m) => ({ default: m.ProfileSetupPage })),
);
const OnboardingPage = lazy(() =>
  import('@/pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage })),
);
const DashboardPage = lazy(() =>
  import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const GamesPage = lazy(() => import('@/pages/GamesPage').then((m) => ({ default: m.GamesPage })));
const MissionsPage = lazy(() =>
  import('@/pages/MissionsPage').then((m) => ({ default: m.MissionsPage })),
);
const RewardsPage = lazy(() =>
  import('@/pages/RewardsPage').then((m) => ({ default: m.RewardsPage })),
);
const LeaderboardPage = lazy(() =>
  import('@/pages/LeaderboardPage').then((m) => ({ default: m.LeaderboardPage })),
);
const ProfilePage = lazy(() =>
  import('@/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const PlayGamePage = lazy(() =>
  import('@/pages/PlayGamePage').then((m) => ({ default: m.PlayGamePage })),
);
const PrivacyPage = lazy(() =>
  import('@/pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage })),
);
const TermsPage = lazy(() => import('@/pages/TermsPage').then((m) => ({ default: m.TermsPage })));

function ProtectedRoute({
  children,
  withLayout = true,
}: {
  children: React.ReactNode;
  withLayout?: boolean;
}) {
  const { userState, loadingAuth } = useApp();

  if (loadingAuth) {
    return (
      <div className="spatial-canvas min-h-screen flex items-center justify-center text-xs font-mono-tech text-cyan-300">
        Loading CyberQuest session...
      </div>
    );
  }

  if (!userState) {
    return <Navigate to="/auth" replace />;
  }

  if (!userState.user.isGuest && !userState.user.profileCompleted) {
    return <Navigate to="/profile-setup" replace />;
  }

  if (!userState.user.onboardingCompleted && !userState.user.isGuest) {
    return <Navigate to="/onboarding" replace />;
  }

  return withLayout ? <SpatialLayout>{children}</SpatialLayout> : <>{children}</>;
}

function ProfileSetupGuard({ children }: { children: React.ReactNode }) {
  const { userState, loadingAuth } = useApp();
  if (loadingAuth) return null;
  if (!userState) return <Navigate to="/auth" replace />;
  if (userState.user.isGuest) return <Navigate to="/dashboard" replace />;
  if (userState.user.profileCompleted) {
    return (
      <Navigate
        to={userState.user.onboardingCompleted ? '/dashboard' : '/onboarding'}
        replace
      />
    );
  }
  return <>{children}</>;
}

function OnboardingGuard({ children }: { children: React.ReactNode }) {
  const { userState, loadingAuth } = useApp();
  if (loadingAuth) return null;
  if (!userState) return <Navigate to="/auth" replace />;
  if (!userState.user.isGuest && !userState.user.profileCompleted) {
    return <Navigate to="/profile-setup" replace />;
  }
  if (userState.user.onboardingCompleted) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

function AppRoutes() {
  const { splashDone } = useApp();
  const { prefs } = useArcadePreferences();

  useEffect(() => {
    document.documentElement.dataset.animation = prefs.animationMode;
  }, [prefs.animationMode]);

  return (
    <Suspense
      fallback={
        <div className="spatial-canvas min-h-screen flex items-center justify-center text-xs font-mono-tech text-cyan-300">
          Loading CyberQuest module...
        </div>
      }
    >
      <Routes>
        <Route
          path="/"
          element={splashDone ? <Navigate to="/dashboard" replace /> : <SplashScreen />}
        />
        <Route path="/splash" element={<SplashScreen />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route
          path="/profile-setup"
          element={
            <ProfileSetupGuard>
              <ProfileSetupPage />
            </ProfileSetupGuard>
          }
        />
        <Route
          path="/onboarding"
          element={
            <OnboardingGuard>
              <OnboardingPage />
            </OnboardingGuard>
          }
        />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games"
          element={
            <ProtectedRoute>
              <GamesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/missions"
          element={
            <ProtectedRoute>
              <MissionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/rewards"
          element={
            <ProtectedRoute>
              <RewardsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/leaderboard"
          element={
            <ProtectedRoute>
              <LeaderboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/play/:gameId"
          element={
            <ProtectedRoute withLayout={false}>
              <PlayGamePage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}

export default App;
