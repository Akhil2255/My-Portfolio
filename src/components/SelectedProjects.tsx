import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, ExternalLink, Github, Shield, Star, X } from 'lucide-react';
import type { ProjectItem } from '../data/portfolioData';
import { usePortfolio } from '../context/PortfolioContext';
import ProjectTrendChart from './ProjectTrendChart';

function formatFilterLabel(categoryName: string): string {
  if (categoryName === 'AI / Machine Learning') return 'AI / ML';
  return categoryName;
}

export default function SelectedProjects() {
  const { projects, categories, loading } = usePortfolio();
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!selectedProject) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedProject(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedProject]);

  // Keep activeCategory valid if projects or categories change from admin
  useEffect(() => {
    if (activeCategory === 'All') return;
    const hasProjectsInCategory = projects.some((p) => p.category === activeCategory);
    if (!hasProjectsInCategory) {
      setActiveCategory('All');
    }
  }, [activeCategory, projects]);

  const filterOptions = useMemo(() => {
    const projectCategoryCounts = new Map<string, number>();
    projects.forEach((p) => {
      if (p.category) {
        projectCategoryCounts.set(
          p.category,
          (projectCategoryCounts.get(p.category) ?? 0) + 1
        );
      }
    });

    const names = new Set<string>();
    categories.forEach((c) => {
      if ((projectCategoryCounts.get(c.name) ?? 0) > 0) {
        names.add(c.name);
      }
    });
    projects.forEach((p) => {
      if (p.category && (projectCategoryCounts.get(p.category) ?? 0) > 0) {
        names.add(p.category);
      }
    });

    const activeCategories = Array.from(names);
    return activeCategories.length > 0 ? ['All', ...activeCategories] : [];
  }, [categories, projects]);

  const filteredProjects = useMemo(() => {
    if (activeCategory === 'All') return projects;
    return projects.filter((project) => project.category === activeCategory);
  }, [activeCategory, projects]);

  const markImageFailed = (id: string) => {
    setFailedImages((prev) => ({ ...prev, [id]: true }));
  };

  return (
    <section id="projects" className="border-b border-[#292929] bg-[#080808] py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-6">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#292929] pb-8 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D7192D]">
              Selected Work
            </p>
            <h2
              data-swarm="text"
              data-swarm-label="Section Title"
              className="mt-2 font-display text-4xl font-bold uppercase tracking-tight text-[#F5F5F5] sm:text-5xl"
            >
              SELECTED PROJECTS
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#999999]">
            Applied work across AI &amp; Machine Learning, cybersecurity engineering, data science, and software systems.
          </p>
        </div>

        {/* Category Filter Buttons (only categories with >= 1 project) */}
        {filterOptions.length > 0 && (
          <div
            role="tablist"
            aria-label="Filter projects by category"
            className="mt-8 flex flex-wrap items-center gap-2"
          >
            {filterOptions.map((category) => {
              const isActive = activeCategory === category;
              const count =
                category === 'All'
                  ? projects.length
                  : projects.filter((p) => p.category === category).length;

              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(category)}
                  className={`inline-flex items-center gap-2 border px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D7192D] ${
                    isActive
                      ? 'border-[#D7192D] bg-[#D7192D] text-[#F5F5F5]'
                      : 'border-[#292929] bg-[#0C0C0C] text-[#999999] hover:border-[#D7192D]/70 hover:text-[#F5F5F5]'
                  }`}
                >
                  <span>{formatFilterLabel(category)}</span>
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      isActive ? 'text-[#F5F5F5]/90' : 'text-[#999999]/70'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Project Cards List */}
        {loading && projects.length === 0 ? (
          <div className="mt-8 space-y-6">
            {[1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="h-48 w-full animate-pulse border border-[#292929] bg-[#0C0C0C]"
              />
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="mt-8 flex flex-col items-start justify-between gap-4 border border-[#292929] bg-[#0C0C0C] p-8 sm:flex-row sm:items-center">
            <div>
              <p className="font-display text-2xl font-bold uppercase text-[#F5F5F5]">
                No projects in {formatFilterLabel(activeCategory)} yet
              </p>
              <p className="mt-1 text-sm text-[#999999]">
                Projects added to this domain will appear here automatically.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveCategory('All')}
              className="border border-[#D7192D] bg-[#D7192D] px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5F5F5] transition-colors hover:bg-transparent"
            >
              Show All Projects
            </button>
          </div>
        ) : (
          <motion.div layout className="mt-8 flex flex-col gap-6">
            <AnimatePresence mode="popLayout">
              {filteredProjects.map((project, index) => {
                const hasFailed = failedImages[project.id] || !project.thumbnailUrl;
                const displayNum = String(index + 1).padStart(2, '0');

                return (
                  <motion.article
                    key={project.id}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    data-swarm="box"
                    data-swarm-label={`Project ${displayNum}`}
                    onClick={() => setSelectedProject(project)}
                    className="group grid w-full cursor-pointer grid-cols-1 items-center gap-6 border border-[#292929] bg-[#0C0C0C] p-5 text-left transition-all duration-200 hover:border-[#D7192D] hover:bg-[#111111] md:grid-cols-12 md:p-6"
                  >
                    {/* Thumbnail */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden border border-[#292929] bg-[#080808] md:col-span-4 lg:col-span-3">
                      {!hasFailed ? (
                        <img
                          src={project.thumbnailUrl}
                          alt={project.thumbnailAlt || `${project.title} thumbnail`}
                          referrerPolicy="no-referrer"
                          onError={() => markImageFailed(project.id)}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center bg-[#111111] p-4 text-center">
                          <Shield className="h-8 w-8 text-[#D7192D]" />
                          <span className="mt-2 text-xs font-medium text-[#999999]">
                            {project.category}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Core Project Info */}
                    <div className="flex flex-col justify-between md:col-span-7 lg:col-span-8">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-display text-2xl font-bold tabular-nums text-[#D7192D]">
                          {displayNum}
                        </span>
                        <span className="border border-[#292929] bg-[#080808] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F5F5F5]">
                          {project.category}
                        </span>
                        {project.isFeatured && (
                          <span className="inline-flex items-center gap-1 border border-[#D7192D]/50 bg-[#D7192D]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#D7192D]">
                            <Star className="h-2.5 w-2.5 fill-current" />
                            <span>Featured</span>
                          </span>
                        )}
                      </div>

                      <h3 className="mt-2.5 font-display text-2xl font-bold uppercase tracking-tight text-[#F5F5F5] transition-colors duration-200 group-hover:text-[#D7192D] sm:text-3xl">
                        {project.title}
                      </h3>

                      <p className="mt-2.5 line-clamp-3 max-w-2xl text-sm leading-relaxed text-[#999999]">
                        {project.description}
                      </p>

                      {/* Technology Tags + Conditional Project Links */}
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                        {project.techTags.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {project.techTags.map((tag) => (
                              <span
                                key={tag}
                                className="border border-[#292929] bg-[#080808] px-2.5 py-1 text-[11px] font-medium text-[#F5F5F5]/85"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}

                        {(project.githubUrl || project.liveUrl) && (
                          <div
                            className="flex flex-wrap items-center gap-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {project.githubUrl && (
                              <a
                                href={project.githubUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`View ${project.title} on GitHub`}
                                className="inline-flex items-center gap-1.5 border border-[#292929] bg-[#080808] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#F5F5F5] transition-colors duration-200 hover:border-[#D7192D] hover:bg-[#D7192D]"
                              >
                                <Github className="h-3.5 w-3.5" />
                                <span>GitHub</span>
                              </a>
                            )}

                            {project.liveUrl && (
                              <a
                                href={project.liveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Open live demo for ${project.title}`}
                                className="inline-flex items-center gap-1.5 border border-[#D7192D] bg-[#D7192D] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#F5F5F5] transition-colors duration-200 hover:bg-transparent"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                <span>Live Demo</span>
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Inspect Arrow */}
                    <div className="hidden items-center justify-end md:col-span-1 md:flex">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedProject(project);
                        }}
                        aria-label={`Inspect ${project.title}`}
                        className="inline-flex h-11 w-11 items-center justify-center border border-[#292929] text-[#F5F5F5] transition-all duration-200 group-hover:border-[#D7192D] group-hover:bg-[#D7192D]"
                      >
                        <ArrowUpRight className="h-5 w-5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </button>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      {/* Project Detail Modal */}
      {selectedProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-[#292929] bg-[#0C0C0C] p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#292929] pb-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D7192D]">
                  {selectedProject.category}
                  {selectedProject.isFeatured ? ' · Featured' : ''}
                </p>
                <h3
                  id="project-modal-title"
                  className="mt-2 font-display text-3xl font-bold uppercase tracking-tight text-[#F5F5F5]"
                >
                  {selectedProject.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close project details"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-[#292929] text-[#F5F5F5] transition-colors hover:border-[#D7192D] hover:text-[#D7192D]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 space-y-6">
              {selectedProject.thumbnailUrl && !failedImages[selectedProject.id] && (
                <div className="aspect-[16/9] w-full overflow-hidden border border-[#292929] bg-[#080808]">
                  <img
                    src={selectedProject.thumbnailUrl}
                    alt={selectedProject.thumbnailAlt || selectedProject.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              <p className="text-sm leading-relaxed text-[#999999] sm:text-base">
                {selectedProject.description}
              </p>

              {selectedProject.trendMetric && (
                <ProjectTrendChart
                  metric={selectedProject.trendMetric}
                  projectId={selectedProject.id}
                  compact={false}
                />
              )}

              {selectedProject.methodology && selectedProject.methodology.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5]">
                    Highlights
                  </h4>
                  <ul className="mt-3 space-y-2.5">
                    {selectedProject.methodology.map((step) => (
                      <li key={step} className="flex items-start gap-3 text-sm text-[#999999]">
                        <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-[#D7192D]" />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedProject.techTags.length > 0 && (
                <div className="border-t border-[#292929] pt-5">
                  <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5]">
                    Technologies
                  </h4>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selectedProject.techTags.map((tag) => (
                      <span
                        key={tag}
                        className="border border-[#292929] bg-[#080808] px-3 py-1 text-xs text-[#F5F5F5]/90"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(selectedProject.githubUrl || selectedProject.liveUrl) && (
                <div className="flex flex-wrap items-center gap-3 border-t border-[#292929] pt-5">
                  {selectedProject.githubUrl && (
                    <a
                      href={selectedProject.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 border border-[#292929] bg-[#080808] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#F5F5F5] transition-colors hover:border-[#D7192D] hover:bg-[#D7192D]"
                    >
                      <Github className="h-4 w-4" />
                      <span>View GitHub</span>
                    </a>
                  )}
                  {selectedProject.liveUrl && (
                    <a
                      href={selectedProject.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 border border-[#D7192D] bg-[#D7192D] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#F5F5F5] transition-colors hover:bg-transparent"
                    >
                      <ExternalLink className="h-4 w-4" />
                      <span>Open Live Demo</span>
                    </a>
                  )}
                </div>
              )}

              {selectedProject.scopeNote && (
                <div className="border border-[#292929] bg-[#080808] p-4 text-xs leading-relaxed text-[#999999]">
                  {selectedProject.scopeNote}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
