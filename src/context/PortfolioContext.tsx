import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  CERTIFICATION_TRACKS,
  DEFAULT_CMS_CONTACT,
  DEFAULT_CMS_PROFILE,
  DEFAULT_SKILL_CATEGORIES,
  EDUCATION_DATA,
  SELECTED_PROJECTS,
  SKILLS_DATA,
  type CategoryItem,
  type CertificationTrack,
  type ContactData,
  type EducationItem,
  type ProfileData,
  type ProjectItem,
  type SkillCategoryItem,
  type SkillItem,
} from '../data/portfolioData';
import {
  fetchAllCmsData,
  type CmsTableStatus,
} from '../lib/cmsService';
import {
  buildDefaultCategoryItems,
  checkPortfolioAdminAccess,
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
  profile: ProfileData;
  education: EducationItem[];
  skillCategories: SkillCategoryItem[];
  skills: SkillItem[];
  certifications: CertificationTrack[];
  contact: ContactData;
  cmsTableStatus: CmsTableStatus;
  cmsLoading: boolean;
  loading: boolean;
  error: string | null;
  dataSource: 'supabase' | 'fallback';
  dbEmpty: boolean;
  supabaseConfigured: boolean;
  session: Session | null;
  authLoading: boolean;
  isAdmin: boolean;
  adminCheckLoading: boolean;
  adminCheckError: string | null;
  isPasswordRecovery: boolean;
  recoveryUrlError: string | null;
  refreshPortfolio: () => Promise<void>;
  refreshCms: () => Promise<void>;
  recheckAdminAccess: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updateUserPassword: (newPassword: string) => Promise<void>;
  clearPasswordRecovery: () => void;
  signOut: () => Promise<void>;
}

const DEFAULT_CMS_TABLE_STATUS: CmsTableStatus = {
  profile: false,
  education: false,
  skillCategories: false,
  skills: false,
  certifications: false,
  contact: false,
};

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<ProjectItem[]>(SELECTED_PROJECTS);
  const [categories, setCategories] = useState<CategoryItem[]>(buildDefaultCategoryItems);
  const [profile, setProfile] = useState<ProfileData>(DEFAULT_CMS_PROFILE);
  const [education, setEducation] = useState<EducationItem[]>(EDUCATION_DATA);
  const [skillCategories, setSkillCategories] = useState<SkillCategoryItem[]>(
    DEFAULT_SKILL_CATEGORIES
  );
  const [skills, setSkills] = useState<SkillItem[]>(SKILLS_DATA);
  const [certifications, setCertifications] =
    useState<CertificationTrack[]>(CERTIFICATION_TRACKS);
  const [contact, setContact] = useState<ContactData>(DEFAULT_CMS_CONTACT);
  const [cmsTableStatus, setCmsTableStatus] = useState<CmsTableStatus>(
    DEFAULT_CMS_TABLE_STATUS
  );
  const [cmsLoading, setCmsLoading] = useState(true);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dataSource, setDataSource] = useState<'supabase' | 'fallback'>('fallback');
  const [dbEmpty, setDbEmpty] = useState(false);

  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminCheckLoading, setAdminCheckLoading] = useState(false);
  const [adminCheckError, setAdminCheckError] = useState<string | null>(null);

  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(
    () => getEarlyRecoveryDetected() || initialRecoveryInfo.isRecoveryUrl
  );
  const [recoveryUrlError, setRecoveryUrlError] = useState<string | null>(
    () => (initialRecoveryInfo.isRecoveryUrl ? initialRecoveryInfo.errorMessage : null)
  );

  const verifyRequestIdRef = useRef(0);
  const sessionRef = useRef<Session | null>(null);
  sessionRef.current = session;
  const dataSourceRef = useRef<'supabase' | 'fallback'>('fallback');
  dataSourceRef.current = dataSource;

  const verifyAdmin = useCallback(async (activeSession: Session | null) => {
    const requestId = ++verifyRequestIdRef.current;

    if (!activeSession) {
      setIsAdmin(false);
      setAdminCheckError(null);
      setAdminCheckLoading(false);
      return;
    }

    setAdminCheckLoading(true);
    setAdminCheckError(null);

    try {
      const result = await checkPortfolioAdminAccess(activeSession.user?.email);
      if (requestId !== verifyRequestIdRef.current) return;

      if (result.errorCode === 'STALE_SESSION') {
        await supabase?.auth.signOut();
        if (requestId !== verifyRequestIdRef.current) return;
        setSession(null);
        setIsAdmin(false);
        setAdminCheckError(result.error);
        return;
      }

      setIsAdmin(result.isAdmin);
      setAdminCheckError(result.error);
    } catch (err) {
      if (requestId !== verifyRequestIdRef.current) return;
      setIsAdmin(false);
      setAdminCheckError(
        err instanceof Error ? err.message : 'Unable to verify admin access.'
      );
    } finally {
      if (requestId === verifyRequestIdRef.current) {
        setAdminCheckLoading(false);
      }
    }
  }, []);

  const recheckAdminAccess = useCallback(async () => {
    if (!supabase) {
      await verifyAdmin(sessionRef.current);
      return;
    }
    setAdminCheckLoading(true);
    const { data } = await supabase.auth.getSession();
    const activeSession = data.session ?? sessionRef.current;
    setSession(activeSession);
    await verifyAdmin(activeSession);
  }, [verifyAdmin]);

  const refreshCms = useCallback(async () => {
    setCmsLoading(true);
    try {
      const bundle = await fetchAllCmsData();
      setProfile(bundle.profile);
      setEducation(bundle.education);
      setSkillCategories(bundle.skillCategories);
      setSkills(bundle.skills);
      setCertifications(bundle.certifications);
      setContact(bundle.contact);
      setCmsTableStatus(bundle.tableStatus);
    } catch {
      // Keep current/default values safely
    } finally {
      setCmsLoading(false);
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
    void refreshCms();
  }, [refreshPortfolio, refreshCms]);

  useEffect(() => {
    if (isAdmin) {
      if (dataSourceRef.current === 'fallback') {
        void refreshPortfolio();
      }
      // Refresh CMS with authenticated admin session so disabled items also appear in /admin
      void refreshCms();
    }
  }, [isAdmin, refreshPortfolio, refreshCms]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setSession(null);
      setIsAdmin(false);
      setAdminCheckError(null);
      setAdminCheckLoading(false);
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
        if (activeSession) {
          setAdminCheckLoading(true);
        }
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
      if (nextSession) {
        setAdminCheckLoading(true);
      }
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
      setAdminCheckLoading(true);
      await verifyAdmin(data.session);
      void refreshPortfolio();
      void refreshCms();
    }
  }, [refreshCms, refreshPortfolio, verifyAdmin]);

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
    setAdminCheckError(null);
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
    setAdminCheckError(null);
  }, []);

  return (
    <PortfolioContext.Provider
      value={{
        projects,
        categories,
        profile,
        education,
        skillCategories,
        skills,
        certifications,
        contact,
        cmsTableStatus,
        cmsLoading,
        loading,
        error,
        dataSource,
        dbEmpty,
        supabaseConfigured: isSupabaseConfigured,
        session,
        authLoading,
        isAdmin,
        adminCheckLoading,
        adminCheckError,
        isPasswordRecovery,
        recoveryUrlError,
        refreshPortfolio,
        refreshCms,
        recheckAdminAccess,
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
