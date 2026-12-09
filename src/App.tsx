
import React, { lazy, Suspense, useState } from 'react';

import { ThemeProvider } from './context/ThemeProvider';
import { Header, type NavModule } from './components/layout/Header';
import { Footer } from './components/layout/Footer';

import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import { PublicPage } from './pages/PublicPage';

import { useAnalytics } from './context/AnalyticsContext';
import { AnalyticsProvider } from './context/AnalyticsContext.tsx';

const Dashboard = lazy(() => import('./pages/Dashboard').then(({ Dashboard }) => ({ default: Dashboard })));
const AuthPage = lazy(() => import('./pages/AuthPage').then(({ AuthPage }) => ({ default: AuthPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then(({ ProfilePage }) => ({ default: ProfilePage })));
const RecoveryPage = lazy(() => import('./pages/RecoveryPage').then(({ RecoveryPage }) => ({ default: RecoveryPage })));

// Lazy-loaded application modules
const PagingPage = lazy(() =>
  import('./pages/PagingPage').then((module) => ({
    default: module.PagingPage,
  }))
);

const SegmentationPage = lazy(() =>
  import('./pages/SegmentationPage').then((module) => ({
    default: module.SegmentationPage,
  }))
);

const VirtualMemoryPage = lazy(() =>
  import('./pages/VirtualMemoryPage').then((module) => ({
    default: module.VirtualMemoryPage,
  }))
);

const ReplacementPage = lazy(() =>
  import('./pages/ReplacementPage').then((module) => ({
    default: module.ReplacementPage,
  }))
);

const AllocationPage = lazy(() =>
  import('./pages/AllocationPage').then((module) => ({
    default: module.AllocationPage,
  }))
);

const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((module) => ({
    default: module.AnalyticsPage,
  }))
);

// Main application content
const AppContent: React.FC = () => {
  const [activeModule, setActiveModule] =
    useState<NavModule>('dashboard');

  const [showProfile, setShowProfile] = useState(false);

  const { reports, captureError } = useAnalytics();

  const { user } = useAuth();

  // Handle module navigation
  const handleModuleSelect = (module: NavModule) => {
    setActiveModule(module);
    setShowProfile(false);
  };

  // Open Profile page
  const handleOpenProfile = () => {
    setShowProfile(true);
  };

  // Render selected module
  const renderActiveModule = () => {
    switch (activeModule) {
      case 'paging':
        return (
          <PagingPage
            onBack={() => setActiveModule('dashboard')}
          />
        );

      case 'segmentation':
        return (
          <SegmentationPage
            onBack={() => setActiveModule('dashboard')}
          />
        );

      case 'virtual-memory':
        return (
          <VirtualMemoryPage
            onBack={() => setActiveModule('dashboard')}
          />
        );

      case 'replacement':
        return (
          <ReplacementPage
            onBack={() => setActiveModule('dashboard')}
          />
        );

      case 'allocation':
        return (
          <AllocationPage
            onBack={() => setActiveModule('dashboard')}
          />
        );

      case 'analytics':
        return (
          <AnalyticsPage
            reports={reports}
            captureError={captureError}
          />
        );

      case 'dashboard':
      default:
        return (
          <Dashboard
            onNavigate={handleModuleSelect}
            reports={reports}
          />
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-bg-base)] text-[var(--color-text-main)] transition-colors duration-200">

      {/* Application Header */}
      <Header
        activeModule={showProfile && user ? null : activeModule}
        onSelectModule={handleModuleSelect}
        onOpenProfile={user ? handleOpenProfile : undefined}
      />

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-6 sm:py-8">
        <Suspense
          fallback={
            <div
              role="status"
              aria-live="polite"
              aria-busy="true"
              className="text-sm text-[var(--color-text-muted)]"
            >
              Loading module...
            </div>
          }
        >
          {showProfile && user ? (
            <ProfilePage />
          ) : (
            renderActiveModule()
          )}
        </Suspense>
      </main>

      {/* Application Footer */}
      <Footer />
    </div>
  );
};

function AppEntry() {
  const [guest, setGuest] = useState(false);
  const { user, loading, recovering, callbackFailed } = useAuth();
  const view = new URLSearchParams(window.location.search).get('view');
  const startGuest = () => {
    window.history.replaceState(window.history.state, '', import.meta.env.BASE_URL);
    setGuest(true);
  };

  if (loading) {
    return <main className="p-8 text-[var(--color-text-main)]"><p role="status">Checking your session…</p></main>;
  }
  if (recovering && user) return <RecoveryPage />;
  if (view === 'about' || view === 'privacy' || view === 'terms' || view === 'contact') {
    return <PublicPage section={view} onGuest={startGuest} />;
  }
  if (callbackFailed || (!user && view === 'account')) return <AuthPage />;
  if (!user && !guest) return <PublicPage onGuest={startGuest} />;

  return (
    <AnalyticsProvider key={user?.id ?? 'guest'}>
      <AppContent />
    </AnalyticsProvider>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Suspense fallback={<main className="p-8"><p role="status">Loading MemoryFlow…</p></main>}>
          <AppEntry />
        </Suspense>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
