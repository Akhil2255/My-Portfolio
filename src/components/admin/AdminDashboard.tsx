import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Award,
  Camera,
  CheckCircle2,
  Database,
  ExternalLink,
  FolderKanban,
  Github,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Pencil,
  Plus,
  Search,
  Shield,
  ShieldAlert,
  Star,
  Trash2,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import type { ProjectItem } from '../../data/portfolioData';
import { usePortfolio } from '../../context/PortfolioContext';
import { seedCmsDefaultsToSupabase } from '../../lib/cmsService';
import {
  createCategoryInDb,
  createProjectInDb,
  deleteCategoryInDb,
  deleteProjectInDb,
  isUuid,
  migrateStarterDataToSupabase,
  swapProjectOrderInDb,
  toggleProjectFeaturedInDb,
  updateProjectInDb,
  type ProjectInput,
} from '../../lib/portfolioService';
import BioManager from './BioManager';
import CertificationsManager from './CertificationsManager';
import ContactManager from './ContactManager';
import EducationManager from './EducationManager';
import ProfileImageManager from './ProfileImageManager';
import ProjectFormModal from './ProjectFormModal';
import SkillsManager from './SkillsManager';

type AdminTab =
  | 'overview'
  | 'projects'
  | 'categories'
  | 'profile-image'
  | 'bio'
  | 'education'
  | 'skills'
  | 'certifications'
  | 'contact';

interface ToastMessage {
  type: 'success' | 'error';
  text: string;
}

interface AdminDashboardProps {
  onBackToPortfolio: () => void;
}

export default function AdminDashboard({ onBackToPortfolio }: AdminDashboardProps) {
  const {
    projects,
    categories,
    profile,
    education,
    skillCategories,
    skills,
    certifications,
    contact,
    cmsTableStatus,
    loading: portfolioLoading,
    error: portfolioError,
    dataSource,
    dbEmpty,
    session,
    isAdmin,
    adminCheckLoading,
    adminCheckError,
    refreshPortfolio,
    refreshCms,
    recheckAdminAccess,
    signOut,
  } = usePortfolio();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [seedingCms, setSeedingCms] = useState(false);

  // Project Form State
  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectItem | null>(null);

  // Filters in Projects tab
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');

  // Confirmation dialogs
  const [deleteTarget, setDeleteTarget] = useState<ProjectItem | null>(null);
  const [deletingProject, setDeletingProject] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [deletingCategory, setDeletingCategory] = useState(false);

  // New Category form
  const [newCategoryName, setNewCategoryName] = useState('');
  const [creatingCategory, setCreatingCategory] = useState(false);

  // Migration state
  const [migrating, setMigrating] = useState(false);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
  };

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    categories.forEach((c) => counts.set(c.name, 0));
    projects.forEach((p) => {
      counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    });
    return counts;
  }, [categories, projects]);

  const featuredCount = useMemo(
    () => projects.filter((p) => p.isFeatured).length,
    [projects]
  );

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      const catMatch = filterCategory === 'All' || p.category === filterCategory;
      const queryMatch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.techTags.some((t) => t.toLowerCase().includes(q));
      return catMatch && queryMatch;
    });
  }, [projects, searchQuery, filterCategory]);

  const nextDisplayOrder = useMemo(() => {
    if (projects.length === 0) return 1;
    return Math.max(...projects.map((p) => p.displayOrder || 0)) + 1;
  }, [projects]);

  const handleSaveProject = async (input: ProjectInput, existingId?: string) => {
    if (existingId) {
      await updateProjectInDb(existingId, input);
      await refreshPortfolio();
      showToast('success', `Updated "${input.title}" and synced the public portfolio.`);
    } else {
      await createProjectInDb(input);
      await refreshPortfolio();
      showToast('success', `Added "${input.title}" to the public portfolio.`);
    }
  };

  const handleConfirmDeleteProject = async () => {
    if (!deleteTarget) return;
    setDeleteError(null);
    if (!isUuid(deleteTarget.id)) {
      const msg =
        'This project record is from local fallback data and does not have a Supabase database UUID. Click "Sync from Supabase" first.';
      setDeleteError(msg);
      showToast('error', msg);
      return;
    }

    setDeletingProject(true);
    try {
      await deleteProjectInDb(deleteTarget.id);
      await refreshPortfolio();
      showToast('success', `Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
      setDeleteError(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to delete project.';
      setDeleteError(msg);
      showToast('error', msg);
    } finally {
      setDeletingProject(false);
    }
  };

  const handleToggleFeatured = async (project: ProjectItem) => {
    if (!isUuid(project.id)) {
      showToast(
        'error',
        'Cannot toggle featured status on a local fallback project. Sync from Supabase first.'
      );
      return;
    }
    try {
      await toggleProjectFeaturedInDb(project.id, !project.isFeatured);
      await refreshPortfolio();
      showToast(
        'success',
        !project.isFeatured
          ? `Marked "${project.title}" as featured.`
          : `Removed featured highlight from "${project.title}".`
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to update featured flag.'
      );
    }
  };

  const handleMoveProject = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= projects.length) return;
    const current = projects[index];
    const neighbor = projects[targetIndex];

    if (!isUuid(current.id) || !isUuid(neighbor.id)) {
      showToast(
        'error',
        'Cannot reorder local fallback projects. Sync from Supabase first.'
      );
      return;
    }

    const orderA = current.displayOrder === neighbor.displayOrder ? index + 1 : current.displayOrder;
    const orderB = current.displayOrder === neighbor.displayOrder ? targetIndex + 1 : neighbor.displayOrder;

    try {
      await swapProjectOrderInDb(
        { id: current.id, displayOrder: orderA },
        { id: neighbor.id, displayOrder: orderB }
      );
      await refreshPortfolio();
      showToast('success', `Updated display order for "${current.title}".`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to reorder project.');
    }
  };

  const handleCreateCategory = async (e: FormEvent) => {
    e.preventDefault();
    const clean = newCategoryName.trim();
    if (!clean) {
      showToast('error', 'Enter a category name.');
      return;
    }
    setCreatingCategory(true);
    try {
      await createCategoryInDb(clean, categories.length + 1);
      await refreshPortfolio();
      setNewCategoryName('');
      showToast('success', `Created category "${clean}".`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to create category.');
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleConfirmDeleteCategory = async () => {
    if (!deleteCategoryTarget) return;
    setDeletingCategory(true);
    try {
      await deleteCategoryInDb(deleteCategoryTarget.id);
      await refreshPortfolio();
      showToast('success', `Removed category "${deleteCategoryTarget.name}".`);
      setDeleteCategoryTarget(null);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Unable to delete category.'
      );
    } finally {
      setDeletingCategory(false);
    }
  };

  const handleMigrateStarter = async () => {
    setMigrating(true);
    try {
      await migrateStarterDataToSupabase();
      await refreshPortfolio();
      showToast('success', 'Starter projects & default categories migrated into Supabase.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Starter data migration failed.'
      );
    } finally {
      setMigrating(false);
    }
  };

  const handleSeedCms = async () => {
    setSeedingCms(true);
    try {
      await seedCmsDefaultsToSupabase();
      await refreshCms();
      showToast('success', 'Portfolio CMS starter profile, education, skills, certifications & contact seeded.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Unable to seed CMS defaults. Run migration 004 first.'
      );
    } finally {
      setSeedingCms(false);
    }
  };

  const allCmsTablesReady =
    cmsTableStatus.profile &&
    cmsTableStatus.education &&
    cmsTableStatus.skillCategories &&
    cmsTableStatus.skills &&
    cmsTableStatus.certifications &&
    cmsTableStatus.contact;

  const hasFallbackCmsRecords =
    education.some((e) => !isUuid(e.id)) ||
    skills.some((s) => !isUuid(s.id)) ||
    certifications.some((c) => !isUuid(c.id));

  if (adminCheckLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080808] text-[#F5F5F5]">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#999999]">
          Verifying admin access...
        </p>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080808] px-6 py-12 text-[#F5F5F5]">
        <div className="w-full max-w-lg border border-[#D7192D]/60 bg-[#0C0C0C] p-6 sm:p-8">
          <div className="flex items-center gap-3 text-[#D7192D]">
            <ShieldAlert className="h-6 w-6 shrink-0" />
            <h1 className="font-display text-2xl font-bold uppercase tracking-tight text-[#F5F5F5]">
              {adminCheckError ? 'Admin Authorization Error' : 'Admin Access Required'}
            </h1>
          </div>

          {adminCheckError ? (
            <>
              <p className="mt-4 text-sm leading-relaxed text-[#999999]">
                Signed in as <span className="text-[#F5F5F5]">{session?.user?.email}</span>, but the authorization query against{' '}
                <code className="text-[#F5F5F5]">public.admin_users</code> failed:
              </p>
              <div className="mt-3 border border-[#D7192D]/40 bg-[#080808] p-3 font-mono text-xs leading-relaxed text-[#F5F5F5]">
                {adminCheckError}
              </div>
            </>
          ) : (
            <>
              <p className="mt-4 text-sm leading-relaxed text-[#999999]">
                Signed in as <span className="text-[#F5F5F5]">{session?.user?.email}</span>, which is not listed in{' '}
                <code className="text-[#F5F5F5]">public.admin_users</code> (or could not be read under current Row Level Security).
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#999999]">
                If your email is already present in <code className="text-[#F5F5F5]">public.admin_users</code>, verify that{' '}
                <code className="text-[#F5F5F5]">GRANT SELECT</code> and the RLS <code className="text-[#F5F5F5]">SELECT</code> policy for{' '}
                <code className="text-[#F5F5F5]">authenticated</code> users match <code className="text-[#F5F5F5]">auth.jwt() -&gt;&gt; &apos;email&apos;</code> case-insensitively.
              </p>
            </>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void recheckAdminAccess()}
              className="border border-[#D7192D] bg-[#D7192D] px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5] transition-colors hover:bg-transparent"
            >
              Retry Check
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="border border-[#292929] px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5] transition-colors hover:border-[#D7192D]"
            >
              Sign Out
            </button>
            <button
              type="button"
              onClick={onBackToPortfolio}
              className="border border-[#292929] px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#999999] transition-colors hover:border-[#F5F5F5] hover:text-[#F5F5F5]"
            >
              Back to Portfolio
            </button>
          </div>
        </div>
      </div>
    );
  }

  const primaryNavItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
  ];

  const customizationNavItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'profile-image', label: 'Profile Image', icon: Camera },
    { id: 'bio', label: 'Bio / About', icon: UserCheck },
    { id: 'education', label: 'Education', icon: GraduationCap },
    { id: 'skills', label: 'Skills & Tooling', icon: Wrench },
    { id: 'certifications', label: 'Certifications', icon: Award },
    { id: 'contact', label: 'Contact Information', icon: Mail },
  ];

  const allNavItems = [...primaryNavItems, ...customizationNavItems];

  const tabMeta: Record<AdminTab, { eyebrow: string; title: string }> = {
    overview: { eyebrow: 'Overview', title: 'Dashboard Overview' },
    projects: { eyebrow: 'Projects', title: 'Manage Projects' },
    categories: { eyebrow: 'Projects / Categories', title: 'Manage Project Categories' },
    'profile-image': { eyebrow: 'Portfolio Customization', title: 'Profile Image Management' },
    bio: { eyebrow: 'Portfolio Customization', title: 'Bio & About Me' },
    education: { eyebrow: 'Portfolio Customization', title: 'Academic Foundation (Education)' },
    skills: { eyebrow: 'Portfolio Customization', title: 'Technical Capabilities (Skills & Tooling)' },
    certifications: { eyebrow: 'Portfolio Customization', title: 'Certifications & Credentials' },
    contact: { eyebrow: 'Portfolio Customization', title: 'Contact Details & Location' },
  };

  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F5F5] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#292929] bg-[#0C0C0C] p-6 lg:flex">
        <div>
          <div className="border-b border-[#292929] pb-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D7192D]">
              Portfolio CMS
            </p>
            <p className="mt-1 font-display text-2xl font-bold uppercase tracking-tight text-[#F5F5F5]">
              {profile.brandName || 'AKHIL FRANCIS'}
            </p>
            <p className="mt-1 truncate text-xs text-[#999999]">{session?.user?.email}</p>
          </div>

          <nav aria-label="Admin Navigation" className="mt-6 space-y-5">
            <div className="space-y-1.5">
              {primaryNavItems.map((item) => {
                const Icon = item.icon;
                const active =
                  activeTab === item.id ||
                  (item.id === 'projects' && activeTab === 'categories');
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex w-full items-center gap-3 border px-3.5 py-2.5 text-left text-xs font-semibold uppercase tracking-[0.14em] transition-colors ${
                      active
                        ? 'border-[#D7192D] bg-[#D7192D]/12 text-[#F5F5F5]'
                        : 'border-transparent text-[#999999] hover:border-[#292929] hover:text-[#F5F5F5]'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#D7192D]' : ''}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="border-t border-[#292929] pt-4">
              <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D7192D]">
                Portfolio Customization
              </p>
              <div className="space-y-1">
                {customizationNavItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`flex w-full items-center gap-3 border px-3.5 py-2 text-left text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                        active
                          ? 'border-[#D7192D] bg-[#D7192D]/12 text-[#F5F5F5]'
                          : 'border-transparent text-[#999999] hover:border-[#292929] hover:text-[#F5F5F5]'
                      }`}
                    >
                      <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#D7192D]' : ''}`} />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </nav>
        </div>

        <div className="space-y-2 border-t border-[#292929] pt-5">
          <button
            type="button"
            onClick={onBackToPortfolio}
            className="flex w-full items-center gap-2.5 border border-[#292929] px-3.5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#F5F5F5] transition-colors hover:border-[#D7192D]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#D7192D]" />
            <span>View Portfolio</span>
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex w-full items-center gap-2.5 border border-transparent px-3.5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#999999] transition-colors hover:border-[#292929] hover:text-[#D7192D]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#292929] bg-[#0C0C0C] px-5 py-4 lg:hidden">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D7192D]">
              Admin CMS
            </p>
            <p className="font-display text-lg font-bold uppercase text-[#F5F5F5]">
              {profile.brandName || 'AKHIL FRANCIS'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingProject(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 border border-[#D7192D] bg-[#D7192D] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#F5F5F5]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Project</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label="Toggle admin menu"
              className="inline-flex h-9 w-9 items-center justify-center border border-[#292929] text-[#F5F5F5]"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="border-b border-[#292929] bg-[#0C0C0C] px-5 py-4 lg:hidden">
            <div className="space-y-1.5">
              {allNavItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 border px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] ${
                      active
                        ? 'border-[#D7192D] bg-[#D7192D]/12 text-[#F5F5F5]'
                        : 'border-transparent text-[#999999]'
                    }`}
                  >
                    <Icon className="h-4 w-4 text-[#D7192D]" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={onBackToPortfolio}
                  className="flex-1 border border-[#292929] px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[#F5F5F5]"
                >
                  View Portfolio
                </button>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="border border-[#292929] px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[#D7192D]"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Workspace Content */}
        <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
          {/* Top Action Bar */}
          <div className="flex flex-col justify-between gap-4 border-b border-[#292929] pb-6 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D7192D]">
                {tabMeta[activeTab].eyebrow}
              </p>
              <h1 className="mt-1 font-display text-3xl font-bold uppercase tracking-tight text-[#F5F5F5] sm:text-4xl">
                {tabMeta[activeTab].title}
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(activeTab === 'projects' || activeTab === 'categories') && (
                <button
                  type="button"
                  onClick={() =>
                    setActiveTab(activeTab === 'categories' ? 'projects' : 'categories')
                  }
                  className="inline-flex items-center gap-2 border border-[#292929] bg-[#0C0C0C] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#F5F5F5] transition-colors hover:border-[#D7192D]"
                >
                  <Layers className="h-4 w-4 text-[#D7192D]" />
                  <span>{activeTab === 'categories' ? 'Back to Projects' : 'Project Categories'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setEditingProject(null);
                  setFormOpen(true);
                }}
                className="hidden items-center gap-2 border border-[#D7192D] bg-[#D7192D] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5] transition-colors hover:bg-transparent sm:inline-flex"
              >
                <Plus className="h-4 w-4" />
                <span>Add Project</span>
              </button>
            </div>
          </div>

          {/* Notification Toast Banner */}
          {toast && (
            <div
              role="status"
              className={`mt-6 flex items-center justify-between gap-3 border px-4 py-3 text-xs ${
                toast.type === 'success'
                  ? 'border-[#292929] bg-[#0C0C0C] text-[#F5F5F5]'
                  : 'border-[#D7192D] bg-[#D7192D]/10 text-[#F5F5F5]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {toast.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#D7192D]" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-[#D7192D]" />
                )}
                <span>{toast.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss notification"
                className="text-[#999999] hover:text-[#F5F5F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Fallback Data Warning Banner */}
          {dataSource === 'fallback' && (
            <div className="mt-6 flex flex-col justify-between gap-4 border border-[#D7192D] bg-[#D7192D]/10 p-5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#D7192D]" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#F5F5F5]">
                    Showing offline fallback projects (not synced with Supabase)
                  </p>
                  <p className="mt-1 text-xs text-[#999999]">
                    {portfolioError ||
                      'Live project records from public.projects could not be loaded yet. Sync from Supabase before editing or deleting.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={portfolioLoading}
                onClick={() => void refreshPortfolio()}
                className="shrink-0 border border-[#D7192D] bg-[#D7192D] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F5F5F5] transition-colors hover:bg-transparent disabled:opacity-50"
              >
                {portfolioLoading ? 'Syncing...' : 'Sync from Supabase'}
              </button>
            </div>
          )}

          {/* Optional Starter Data Migration Prompt when Supabase table is empty */}
          {dbEmpty && (
            <div className="mt-6 flex flex-col justify-between gap-4 border border-[#D7192D]/60 bg-[#0C0C0C] p-5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <Database className="mt-0.5 h-5 w-5 shrink-0 text-[#D7192D]" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#F5F5F5]">
                    Your Supabase projects table is currently empty
                  </p>
                  <p className="mt-1 text-xs text-[#999999]">
                    Import the starter projects (including Liver Disease Prediction) and default categories with one click, or create a brand-new project.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={migrating}
                onClick={() => void handleMigrateStarter()}
                className="shrink-0 border border-[#D7192D] bg-[#D7192D] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F5F5F5] transition-colors hover:bg-transparent disabled:opacity-50"
              >
                {migrating ? 'Importing...' : 'Import Starter Projects'}
              </button>
            </div>
          )}

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="mt-8 space-y-8">
              {/* CMS Sync / Migration Notice */}
              {(!allCmsTablesReady || hasFallbackCmsRecords) && (
                <div className="flex flex-col justify-between gap-4 border border-[#D7192D]/60 bg-[#0C0C0C] p-5 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <Database className="mt-0.5 h-5 w-5 shrink-0 text-[#D7192D]" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#F5F5F5]">
                        {!allCmsTablesReady
                          ? 'Portfolio Customization CMS migration pending'
                          : 'Sync starter Portfolio Customization records to Supabase'}
                      </p>
                      <p className="mt-1 text-xs text-[#999999]">
                        {!allCmsTablesReady
                          ? 'Run supabase/migrations/004_portfolio_customization_cms.sql in Supabase SQL Editor, then click Seed CMS Defaults.'
                          : 'Seed default profile, education, skills, certifications, and contact entries into Supabase so you can customize them.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={seedingCms || !allCmsTablesReady}
                    onClick={() => void handleSeedCms()}
                    className="shrink-0 border border-[#D7192D] bg-[#D7192D] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F5F5F5] transition-colors hover:bg-transparent disabled:opacity-50"
                  >
                    {seedingCms ? 'Seeding...' : 'Seed CMS Defaults'}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="border border-[#292929] bg-[#0C0C0C] p-6">
                  <p className="text-xs uppercase tracking-[0.16em] text-[#999999]">
                    Total Projects
                  </p>
                  <p className="mt-2 font-display text-4xl font-bold tabular-nums text-[#F5F5F5]">
                    {projects.length}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#D7192D]">
                    {featuredCount} featured
                  </p>
                </div>

                <div className="border border-[#292929] bg-[#0C0C0C] p-6">
                  <p className="text-xs uppercase tracking-[0.16em] text-[#999999]">
                    Education Entries
                  </p>
                  <p className="mt-2 font-display text-4xl font-bold tabular-nums text-[#F5F5F5]">
                    {education.length}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#999999]">
                    {education.filter((e) => e.isEnabled).length} active
                  </p>
                </div>

                <div className="border border-[#292929] bg-[#0C0C0C] p-6">
                  <p className="text-xs uppercase tracking-[0.16em] text-[#999999]">
                    Technical Skills
                  </p>
                  <p className="mt-2 font-display text-4xl font-bold tabular-nums text-[#D7192D]">
                    {skills.length}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#999999]">
                    {skillCategories.length} categories
                  </p>
                </div>

                <div className="border border-[#292929] bg-[#0C0C0C] p-6">
                  <p className="text-xs uppercase tracking-[0.16em] text-[#999999]">
                    Certifications
                  </p>
                  <p className="mt-2 font-display text-4xl font-bold tabular-nums text-[#F5F5F5]">
                    {certifications.length}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#999999]">
                    {certifications.filter((c) => c.isEnabled).length} visible
                  </p>
                </div>
              </div>

              {/* Quick Jump Cards to Portfolio Customization */}
              <div className="border border-[#292929] bg-[#0C0C0C] p-6">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D7192D]">
                  Portfolio Customization
                </p>
                <h2 className="mt-1 font-display text-xl font-bold uppercase tracking-tight text-[#F5F5F5]">
                  Quick Section Editors
                </h2>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {customizationNavItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className="flex items-center gap-3 border border-[#292929] bg-[#080808] p-4 text-left transition-colors hover:border-[#D7192D]"
                      >
                        <Icon className="h-5 w-5 shrink-0 text-[#D7192D]" />
                        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F5F5F5]">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Projects Grouped by Category */}
              <div className="border border-[#292929] bg-[#0C0C0C] p-6">
                <div className="flex items-center justify-between border-b border-[#292929] pb-4">
                  <h2 className="font-display text-xl font-bold uppercase tracking-tight text-[#F5F5F5]">
                    Projects by Category
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('projects')}
                    className="text-xs font-semibold uppercase tracking-wider text-[#D7192D] hover:underline"
                  >
                    Open All Projects
                  </button>
                </div>

                <div className="mt-5 space-y-4">
                  {Array.from(categoryCounts.entries()).map(([name, count]) => {
                    const pct =
                      projects.length > 0 ? Math.round((count / projects.length) * 100) : 0;
                    return (
                      <div key={name}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#F5F5F5]">{name}</span>
                          <span className="font-mono tabular-nums text-[#999999]">
                            {count} {count === 1 ? 'project' : 'projects'}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full bg-[#292929]/70">
                          <div
                            className="h-full bg-[#D7192D] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* PROJECTS TAB */}
          {activeTab === 'projects' && (
            <div className="mt-8 space-y-6">
              {/* Filter Bar */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="relative sm:col-span-8">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#999999]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search projects by title, description, or tech tag..."
                    className="w-full border border-[#292929] bg-[#0C0C0C] py-2.5 pl-10 pr-4 text-xs text-[#F5F5F5] placeholder-[#999999]/60 focus:border-[#D7192D] focus:outline-none"
                  />
                </div>
                <select
                  aria-label="Filter projects by category"
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="border border-[#292929] bg-[#0C0C0C] px-3.5 py-2.5 text-xs text-[#F5F5F5] focus:border-[#D7192D] focus:outline-none sm:col-span-4"
                >
                  <option value="All">All Categories ({projects.length})</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name} ({categoryCounts.get(cat.name) ?? 0})
                    </option>
                  ))}
                </select>
              </div>

              {/* Project List */}
              {filteredProjects.length === 0 ? (
                <div className="border border-[#292929] bg-[#0C0C0C] p-10 text-center">
                  <p className="font-display text-2xl font-bold uppercase text-[#F5F5F5]">
                    No Matching Projects
                  </p>
                  <p className="mt-2 text-xs text-[#999999]">
                    Adjust your search filters or add a new project.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredProjects.map((project) => {
                    const globalIdx = projects.findIndex((p) => p.id === project.id);
                    const canReorder = filterCategory === 'All' && !searchQuery.trim();

                    return (
                      <div
                        key={project.id}
                        className="flex flex-col justify-between gap-5 border border-[#292929] bg-[#0C0C0C] p-4 sm:p-5 md:flex-row md:items-center"
                      >
                        <div className="flex items-start gap-4">
                          {/* Reorder Controls */}
                          {canReorder && (
                            <div className="flex flex-col items-center gap-1 pt-1">
                              <button
                                type="button"
                                disabled={globalIdx <= 0}
                                onClick={() => void handleMoveProject(globalIdx, 'up')}
                                aria-label={`Move ${project.title} up`}
                                className="border border-[#292929] p-1 text-[#999999] transition-colors hover:border-[#D7192D] hover:text-[#F5F5F5] disabled:opacity-30"
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                              <span className="font-mono text-[10px] tabular-nums text-[#999999]">
                                #{project.displayOrder}
                              </span>
                              <button
                                type="button"
                                disabled={globalIdx === projects.length - 1}
                                onClick={() => void handleMoveProject(globalIdx, 'down')}
                                aria-label={`Move ${project.title} down`}
                                className="border border-[#292929] p-1 text-[#999999] transition-colors hover:border-[#D7192D] hover:text-[#F5F5F5] disabled:opacity-30"
                              >
                                <ArrowDown className="h-3 w-3" />
                              </button>
                            </div>
                          )}

                          {/* Thumbnail */}
                          <div className="hidden h-20 w-28 shrink-0 overflow-hidden border border-[#292929] bg-[#080808] sm:block">
                            {project.thumbnailUrl ? (
                              <img
                                src={project.thumbnailUrl}
                                alt={project.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center">
                                <Shield className="h-5 w-5 text-[#D7192D]" />
                              </div>
                            )}
                          </div>

                          {/* Details */}
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="border border-[#292929] bg-[#080808] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#F5F5F5]">
                                {project.category}
                              </span>
                              {project.isFeatured && (
                                <span className="inline-flex items-center gap-1 border border-[#D7192D]/50 bg-[#D7192D]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#D7192D]">
                                  <Star className="h-2.5 w-2.5 fill-current" />
                                  <span>Featured</span>
                                </span>
                              )}
                            </div>

                            <h3 className="mt-1.5 font-display text-xl font-bold uppercase tracking-tight text-[#F5F5F5]">
                              {project.title}
                            </h3>
                            <p className="mt-1 line-clamp-2 max-w-2xl text-xs leading-relaxed text-[#999999]">
                              {project.description}
                            </p>

                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                              {project.techTags.map((tag) => (
                                <span
                                  key={tag}
                                  className="border border-[#292929] bg-[#080808] px-2 py-0.5 text-[10px] text-[#F5F5F5]/80"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          {project.githubUrl && (
                            <a
                              href={project.githubUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="Open GitHub repository"
                              className="inline-flex h-9 w-9 items-center justify-center border border-[#292929] text-[#999999] transition-colors hover:border-[#D7192D] hover:text-[#F5F5F5]"
                            >
                              <Github className="h-4 w-4" />
                            </a>
                          )}
                          {project.liveUrl && (
                            <a
                              href={project.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="Open live demo"
                              className="inline-flex h-9 w-9 items-center justify-center border border-[#292929] text-[#999999] transition-colors hover:border-[#D7192D] hover:text-[#F5F5F5]"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() => void handleToggleFeatured(project)}
                            title={project.isFeatured ? 'Unmark Featured' : 'Mark as Featured'}
                            className={`inline-flex h-9 items-center gap-1.5 border px-3 text-[11px] font-semibold uppercase tracking-wider transition-colors ${
                              project.isFeatured
                                ? 'border-[#D7192D] bg-[#D7192D]/15 text-[#D7192D]'
                                : 'border-[#292929] text-[#999999] hover:border-[#D7192D] hover:text-[#F5F5F5]'
                            }`}
                          >
                            <Star className={`h-3.5 w-3.5 ${project.isFeatured ? 'fill-current' : ''}`} />
                            <span className="hidden sm:inline">
                              {project.isFeatured ? 'Featured' : 'Feature'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (!isUuid(project.id)) {
                                showToast(
                                  'error',
                                  'Cannot edit a local fallback project. Click "Sync from Supabase" first.'
                                );
                                return;
                              }
                              setEditingProject(project);
                              setFormOpen(true);
                            }}
                            className="inline-flex h-9 items-center gap-1.5 border border-[#292929] px-3 text-[11px] font-semibold uppercase tracking-wider text-[#F5F5F5] transition-colors hover:border-[#D7192D]"
                          >
                            <Pencil className="h-3.5 w-3.5 text-[#D7192D]" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError(null);
                              setDeleteTarget(project);
                            }}
                            className="inline-flex h-9 items-center gap-1.5 border border-[#292929] px-3 text-[11px] font-semibold uppercase tracking-wider text-[#999999] transition-colors hover:border-[#D7192D] hover:bg-[#D7192D] hover:text-[#F5F5F5]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* CATEGORIES TAB */}
          {activeTab === 'categories' && (
            <div className="mt-8 space-y-6">
              <form
                onSubmit={handleCreateCategory}
                className="flex flex-col gap-3 border border-[#292929] bg-[#0C0C0C] p-5 sm:flex-row"
              >
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Create a custom category (e.g. Cloud Security, DevSecOps)"
                  className="flex-1 border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-xs text-[#F5F5F5] placeholder-[#999999]/50 focus:border-[#D7192D] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={creatingCategory}
                  className="inline-flex items-center justify-center gap-2 border border-[#D7192D] bg-[#D7192D] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5] transition-colors hover:bg-transparent disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  <span>{creatingCategory ? 'Adding...' : 'Add Category'}</span>
                </button>
              </form>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((cat) => {
                  const count = categoryCounts.get(cat.name) ?? 0;
                  const canDelete = !cat.isDefault && count === 0 && !cat.id.startsWith('default-');

                  return (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between border border-[#292929] bg-[#0C0C0C] p-5"
                    >
                      <div>
                        <p className="font-display text-lg font-bold uppercase text-[#F5F5F5]">
                          {cat.name}
                        </p>
                        <p className="mt-1 font-mono text-xs tabular-nums text-[#999999]">
                          {count} {count === 1 ? 'project' : 'projects'}
                        </p>
                      </div>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteCategoryTarget({ id: cat.id, name: cat.name })
                          }
                          aria-label={`Delete ${cat.name}`}
                          className="border border-[#292929] p-2 text-[#999999] transition-colors hover:border-[#D7192D] hover:text-[#D7192D]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* PROFILE IMAGE TAB */}
          {activeTab === 'profile-image' && (
            <div className="mt-8">
              <ProfileImageManager
                profile={profile}
                tableReady={cmsTableStatus.profile}
                onSaved={refreshCms}
                onNotify={showToast}
              />
            </div>
          )}

          {/* BIO / ABOUT TAB */}
          {activeTab === 'bio' && (
            <div className="mt-8">
              <BioManager
                profile={profile}
                tableReady={cmsTableStatus.profile}
                onSaved={refreshCms}
                onNotify={showToast}
              />
            </div>
          )}

          {/* EDUCATION TAB */}
          {activeTab === 'education' && (
            <div className="mt-8">
              <EducationManager
                education={education}
                tableReady={cmsTableStatus.education}
                onSaved={refreshCms}
                onNotify={showToast}
              />
            </div>
          )}

          {/* SKILLS & TOOLING TAB */}
          {activeTab === 'skills' && (
            <div className="mt-8">
              <SkillsManager
                skillCategories={skillCategories}
                skills={skills}
                tableReady={cmsTableStatus.skills && cmsTableStatus.skillCategories}
                onSaved={refreshCms}
                onNotify={showToast}
              />
            </div>
          )}

          {/* CERTIFICATIONS TAB */}
          {activeTab === 'certifications' && (
            <div className="mt-8">
              <CertificationsManager
                certifications={certifications}
                tableReady={cmsTableStatus.certifications}
                onSaved={refreshCms}
                onNotify={showToast}
              />
            </div>
          )}

          {/* CONTACT INFORMATION TAB */}
          {activeTab === 'contact' && (
            <div className="mt-8">
              <ContactManager
                contact={contact}
                tableReady={cmsTableStatus.contact}
                onSaved={refreshCms}
                onNotify={showToast}
              />
            </div>
          )}
        </main>
      </div>

      {/* Add / Edit Project Modal */}
      <ProjectFormModal
        isOpen={formOpen}
        editingProject={editingProject}
        categories={categories}
        nextDisplayOrder={nextDisplayOrder}
        onSave={handleSaveProject}
        onCategoryAdded={refreshPortfolio}
        onClose={() => {
          setFormOpen(false);
          setEditingProject(null);
        }}
      />

      {/* Delete Project Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!deletingProject) {
              setDeleteTarget(null);
              setDeleteError(null);
            }
          }}
        >
          <div
            className="w-full max-w-md border border-[#D7192D] bg-[#0C0C0C] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-[#D7192D]">
              <AlertTriangle className="h-5 w-5" />
              <h2
                id="delete-confirm-title"
                className="font-display text-xl font-bold uppercase text-[#F5F5F5]"
              >
                Confirm Project Deletion
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#999999]">
              Are you sure you want to permanently delete{' '}
              <span className="font-semibold text-[#F5F5F5]">
                &ldquo;{deleteTarget.title}&rdquo;
              </span>
              ? This action cannot be undone.
            </p>
            {deleteError && (
              <div
                role="alert"
                className="mt-4 border border-[#D7192D] bg-[#D7192D]/10 px-3 py-2.5 text-xs text-[#F5F5F5]"
              >
                {deleteError}
              </div>
            )}
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deletingProject}
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteError(null);
                }}
                className="border border-[#292929] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#999999] hover:text-[#F5F5F5]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingProject}
                onClick={() => void handleConfirmDeleteProject()}
                className="border border-[#D7192D] bg-[#D7192D] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F5F5F5] transition-colors hover:bg-transparent disabled:opacity-50"
              >
                {deletingProject ? 'Deleting...' : 'Delete Project'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Category Confirmation Modal */}
      {deleteCategoryTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => !deletingCategory && setDeleteCategoryTarget(null)}
        >
          <div
            className="w-full max-w-md border border-[#D7192D] bg-[#0C0C0C] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-xl font-bold uppercase text-[#F5F5F5]">
              Delete Category
            </h2>
            <p className="mt-3 text-sm text-[#999999]">
              Remove custom category{' '}
              <span className="font-semibold text-[#F5F5F5]">
                {deleteCategoryTarget.name}
              </span>
              ?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deletingCategory}
                onClick={() => setDeleteCategoryTarget(null)}
                className="border border-[#292929] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#999999]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingCategory}
                onClick={() => void handleConfirmDeleteCategory()}
                className="border border-[#D7192D] bg-[#D7192D] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F5F5F5]"
              >
                {deletingCategory ? 'Removing...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
