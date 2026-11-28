import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import SelectedProjects from './components/SelectedProjects';
import EducationAndSkills from './components/EducationAndSkills';
import WorkProcess from './components/WorkProcess';
import QuotePanel from './components/QuotePanel';
import ContactSection from './components/ContactSection';
import Footer from './components/Footer';
import SwarmRebuild from './components/SwarmRebuild';
import ScrollProgressBar from './components/ScrollProgressBar';
import TerminalModal from './components/TerminalModal';
import AdminLogin from './components/admin/AdminLogin';
import AdminDashboard from './components/admin/AdminDashboard';
import ResetPasswordPage from './components/admin/ResetPasswordPage';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext';

function isAdminLocation(): boolean {
  if (typeof window === 'undefined') return false;
  const normalizedPath = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  return (
    normalizedPath === '/admin' ||
    normalizedPath.startsWith('/admin/') ||
    window.location.hash.toLowerCase() === '#admin'
  );
}

function isResetPasswordLocation(): boolean {
  if (typeof window === 'undefined') return false;
  const normalizedPath = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  const hashRaw = window.location.hash.replace(/^#/, '').toLowerCase();
  const searchParams = new URLSearchParams(window.location.search);
  const hashParams = new URLSearchParams(hashRaw);

  return (
    normalizedPath === '/reset-password' ||
    hashRaw === 'reset-password' ||
    searchParams.get('type')?.toLowerCase() === 'recovery' ||
    hashParams.get('type')?.toLowerCase() === 'recovery'
  );
}

function AppRouter() {
  const { session, authLoading, isPasswordRecovery } = usePortfolio();
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(isAdminLocation);
  const [isResetRoute, setIsResetRoute] = useState<boolean>(isResetPasswordLocation);

  useEffect(() => {
    const syncRoute = () => {
      setIsAdminRoute(isAdminLocation());
      setIsResetRoute(isResetPasswordLocation());
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const navigateTo = useCallback((path: '/' | '/admin', replace = false) => {
    if (typeof window === 'undefined') return;
    if (replace) {
      window.history.replaceState({}, '', path);
    } else if (window.location.pathname !== path || window.location.hash) {
      window.history.pushState({}, '', path);
    }
    setIsAdminRoute(path === '/admin');
    setIsResetRoute(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  if (isPasswordRecovery || isResetRoute) {
    return (
      <ResetPasswordPage
        onCompleteToAdmin={() => navigateTo('/admin', true)}
        onBackToPortfolio={() => navigateTo('/', true)}
      />
    );
  }

  if (isAdminRoute) {
    if (authLoading) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#080808] text-[#F5F5F5]">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#999999]">
            Loading Admin Console...
          </p>
        </div>
      );
    }

    if (!session) {
      return <AdminLogin onBackToPortfolio={() => navigateTo('/')} />;
    }

    return <AdminDashboard onBackToPortfolio={() => navigateTo('/')} />;
  }

  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F5F5]">
      <ScrollProgressBar />
      <Navbar />
      <main>
        <Hero />
        <SelectedProjects />
        <EducationAndSkills />
        <WorkProcess />
        <QuotePanel />
        <ContactSection />
      </main>
      <Footer
        onOpenTerminal={() => setTerminalOpen(true)}
        onOpenAdmin={() => navigateTo('/admin')}
      />
      <SwarmRebuild />
      <TerminalModal isOpen={terminalOpen} onOpenChange={setTerminalOpen} />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <PortfolioProvider>
        <AppRouter />
      </PortfolioProvider>
    </MotionConfig>
  );
}
