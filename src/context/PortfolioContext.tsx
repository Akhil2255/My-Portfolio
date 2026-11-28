import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  SELECTED_PROJECTS,
  type CategoryItem,
  type ProjectItem,
} from '../data/portfolioData';
import {
  buildDefaultCategoryItems,
  checkIsPortfolioAdmin,
  fetchProjectsAndCategories,
} from '../lib/portfolioService';
import {
  getEarlyRecoveryDetected,
  initialRecoveryInfo,
  isSupabaseConfigured,
  PASSWORD_RESET_REDIRECT_URL,
  resetEarlyRecoveryDetected,
  supabase,
} from '../lib/supabase';

interface PortfolioContextValue {
  projects: ProjectItem[];
  categories: CategoryItem[];
  loading: boolean;
  error: string | null;
  dataSource: 'supabase' | 'fallback';
  dbEmpty: boolean;
  supabaseConfigured: boolean;
  session: Session | null;
  authLoading: boolean;
  isAdmin: boolean;
  adminCheckLoading: boolean;
  isPasswordRecovery: boolean;
  recoveryUrlError: string | null;
  refreshPortfolio: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updateUserPassword: (newPassword: string) => Promise<void>;
  clearPasswordRecovery: () => void;
  signOut: () => Promise<void>;
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<ProjectItem[]>(SELECTED_PROJECTS);
  const [categories, setCategories] = useState<CategoryItem[]>(buildDefaultCategoryItems);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dataSource, setDataSource] = useState<'supabase' | 'fallback'>('fallback');
  const [dbEmpty, setDbEmpty] = useState(false);

  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminCheckLoading, setAdminCheckLoading] = useState(false);

  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(
    () => getEarlyRecoveryDetected() || initialRecoveryInfo.isRecoveryUrl
  );
  const [recoveryUrlError, setRecoveryUrlError] = useState<string | null>(
    () => (initialRecoveryInfo.isRecoveryUrl ? initialRecoveryInfo.errorMessage : null)
  );

  const verifyAdmin = useCallback(async (activeSession: Session | null) => {
    if (!activeSession?.user?.email) {
      setIsAdmin(false);
      setAdminCheckLoading(false);
      return;
    }
    setAdminCheckLoading(true);
    try {
      const allowed = await checkIsPortfolioAdmin(activeSession.user.email);
      setIsAdmin(allowed);
    } finally {
      setAdminCheckLoading(false);
    }
  }, []);

  const refreshPortfolio = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchProjectsAndCategories();
      setProjects(result.projects);
      setCategories(result.categories);
      setDataSource(result.source);
      setDbEmpty(result.dbEmpty);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load portfolio data.');
      setProjects((prev) => (prev.length > 0 ? prev : SELECTED_PROJECTS));
      setCategories((prev) =>
        prev.length > 0 ? prev : buildDefaultCategoryItems()
      );
      setDataSource('fallback');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPortfolio();
  }, [refreshPortfolio]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setSession(null);
      setIsAdmin(false);
      setAuthLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        const activeSession = data.session ?? null;
        setSession(activeSession);
        setAuthLoading(false);
        if (getEarlyRecoveryDetected()) {
          setIsPasswordRecovery(true);
        }
        void verifyAdmin(activeSession);
      })
      .catch(() => {
        if (!mounted) return;
        setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;

      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
        setRecoveryUrlError(null);
      }

      setSession(nextSession);
      setAuthLoading(false);
      void verifyAdmin(nextSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [verifyAdmin]);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    if (!supabase) {
      throw new Error('Supabase is not configured. Check your environment variables.');
    }
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (signInError) {
      throw new Error(signInError.message || 'Invalid credentials.');
    }
    resetEarlyRecoveryDetected();
    setIsPasswordRecovery(false);
    setRecoveryUrlError(null);
    if (data.session) {
      setSession(data.session);
      await verifyAdmin(data.session);
    }
  }, [verifyAdmin]);

  const requestPasswordReset = useCallback(async (email: string) => {
    if (!supabase) {
      throw new Error('Supabase is not configured. Check your environment variables.');
    }
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      throw new Error('Please enter your admin email address.');
    }
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: PASSWORD_RESET_REDIRECT_URL,
    });
    if (resetError) {
      throw new Error(resetError.message || 'Unable to send password reset email.');
    }
  }, []);

  const updateUserPassword = useCallback(async (newPassword: string) => {
    if (!supabase) {
      throw new Error('Supabase is not configured. Check your environment variables.');
    }
    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });
    if (updateError) {
      throw new Error(updateError.message || 'Unable to update password.');
    }
    // Clear temporary recovery session so the admin logs in cleanly with the new password
    await supabase.auth.signOut();
    setSession(null);
    setIsAdmin(false);
  }, []);

  const clearPasswordRecovery = useCallback(() => {
    resetEarlyRecoveryDetected();
    setIsPasswordRecovery(false);
    setRecoveryUrlError(null);
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    resetEarlyRecoveryDetected();
    setIsPasswordRecovery(false);
    setSession(null);
    setIsAdmin(false);
  }, []);

  return (
    <PortfolioContext.Provider
      value={{
        projects,
        categories,
        loading,
        error,
        dataSource,
        dbEmpty,
        supabaseConfigured: isSupabaseConfigured,
        session,
        authLoading,
        isAdmin,
        adminCheckLoading,
        isPasswordRecovery,
        recoveryUrlError,
        refreshPortfolio,
        signInWithEmail,
        requestPasswordReset,
        updateUserPassword,
        clearPasswordRecovery,
        signOut,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error('usePortfolio must be used inside a PortfolioProvider.');
  }
  return ctx;
}
