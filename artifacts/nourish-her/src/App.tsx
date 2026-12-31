import { type ReactNode, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Link, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { ArrowRight } from 'lucide-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Shell } from '@/components/Shell';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AuthProvider, useAuth } from '@/lib/auth';
import { I18nProvider, useI18n } from '@/lib/i18n';

import Home from '@/pages/Home';
import Auth from '@/pages/Auth';
import Onboarding from '@/pages/Onboarding';
import Dashboard from '@/pages/Dashboard';
import Cycle from '@/pages/Cycle';
import Pcos from '@/pages/Pcos';
import Menopause from '@/pages/Menopause';
import Nutrition from '@/pages/Nutrition';
import Hygiene from '@/pages/Hygiene';
import Fitness from '@/pages/Fitness';
import Sleep from '@/pages/Sleep';
import Reminders from '@/pages/Reminders';
import Community from '@/pages/Community';
import Progress from '@/pages/Progress';
import Settings from '@/pages/Settings';

const queryClient = new QueryClient();

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  const { t } = useI18n();

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [loading, user, navigate]);

  if (loading) {
    return (
      <div className="grid min-h-[100dvh] place-items-center bg-[#FAF8F1] text-sm font-medium text-[#5E6E61]">
        {t('common.loading')}
      </div>
    );
  }

  if (!user) return null;
  return <Shell>{children}</Shell>;
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  const { t } = useI18n();

  useEffect(() => {
    if (!loading && !user) navigate('/auth');
  }, [loading, user, navigate]);

  if (loading) {
    return (
      <div className="grid min-h-[100dvh] place-items-center bg-[#FAF8F1] text-sm font-medium text-[#5E6E61]">
        {t('common.loading')}
      </div>
    );
  }
  if (!user) return null;
  return <>{children}</>;
}

function NotFound() {
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-[#FAF8F1] px-6 text-center text-[#35483B]">
      <div>
        <p className="text-sm font-bold text-[#667867]">404</p>
        <h1 className="mt-2 font-display text-5xl">This page wandered off.</h1>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#35483B] px-5 py-3 text-sm font-semibold text-[#FAF8F1]"
        >
          Return home <ArrowRight size={15} />
        </Link>
      </div>
    </div>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function AppRouter() {
  return (
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/auth" component={Auth} />
        <Route path="/onboarding">
          <ProtectedRoute>
            <Onboarding />
          </ProtectedRoute>
        </Route>
        <Route path="/dashboard">
          <RequireAuth><Dashboard /></RequireAuth>
        </Route>
        <Route path="/cycle">
          <RequireAuth><Cycle /></RequireAuth>
        </Route>
        <Route path="/pcos">
          <RequireAuth><Pcos /></RequireAuth>
        </Route>
        <Route path="/menopause">
          <RequireAuth><Menopause /></RequireAuth>
        </Route>
        <Route path="/nutrition">
          <RequireAuth><Nutrition /></RequireAuth>
        </Route>
        <Route path="/hygiene">
          <RequireAuth><Hygiene /></RequireAuth>
        </Route>
        <Route path="/fitness">
          <RequireAuth><Fitness /></RequireAuth>
        </Route>
        <Route path="/sleep">
          <RequireAuth><Sleep /></RequireAuth>
        </Route>
        <Route path="/reminders">
          <RequireAuth><Reminders /></RequireAuth>
        </Route>
        <Route path="/community">
          <RequireAuth><Community /></RequireAuth>
        </Route>
        <Route path="/progress">
          <RequireAuth><Progress /></RequireAuth>
        </Route>
        <Route path="/settings">
          <RequireAuth><Settings /></RequireAuth>
        </Route>
        <Route component={NotFound} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <AuthProvider>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
              <AppRouter />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </AuthProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}

export default App;
