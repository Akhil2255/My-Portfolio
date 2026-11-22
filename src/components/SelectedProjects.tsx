import { useEffect, useState } from 'react';
import { ArrowUpRight, Shield, X } from 'lucide-react';
import { SELECTED_PROJECTS, type ProjectItem } from '../data/portfolioData';
import ProjectTrendChart from './ProjectTrendChart';

export default function SelectedProjects() {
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
              Featured Project
            </p>
            <h2
              data-swarm="text"
              data-swarm-label="Section Title"
              className="mt-2 font-display text-4xl font-bold uppercase tracking-tight text-[#F5F5F5] sm:text-5xl"
            >
              LIVER DISEASE IDENTIFICATION
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#999999]">
            End-to-end Liver Disease Identification through AI and ML — spanning clinical preprocessing, model benchmarking, and diagnostic inference.
          </p>
        </div>

        {/* Three Horizontal Project Showcase Cards */}
        <div className="mt-10 flex flex-col gap-6">
          {SELECTED_PROJECTS.map((project) => {
            const hasFailed = failedImages[project.id];
            return (
              <button
                key={project.id}
                type="button"
                data-swarm="box"
                data-swarm-label={`Project ${project.number}`}
                onClick={() => setSelectedProject(project)}
                className="group grid w-full grid-cols-1 items-center gap-6 border border-[#292929] bg-[#0C0C0C] p-5 text-left transition-all duration-200 hover:border-[#D7192D] hover:bg-[#111111] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D7192D] md:grid-cols-12 md:p-6"
              >
                {/* Thumbnail */}
                <div className="relative aspect-[4/3] w-full overflow-hidden border border-[#292929] bg-[#080808] md:col-span-3">
                  {!hasFailed ? (
                    <img
                      src={project.thumbnail}
                      alt={project.thumbnailAlt}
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

                {/* Project Number, Category, Title & Metadata */}
                <div className="flex flex-col justify-between md:col-span-5">
                  <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                    <span className="font-display text-2xl font-bold tabular-nums text-[#D7192D]">
                      {project.number}
                    </span>
                    <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#999999]">
                      {project.category}
                    </span>
                  </div>

                  <h3 className="mt-2 font-display text-2xl font-bold uppercase tracking-tight text-[#F5F5F5] transition-colors duration-200 group-hover:text-[#D7192D] sm:text-3xl">
                    {project.title}
                  </h3>

                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#999999]">
                    {project.summary}
                  </p>

                  {/* Unboxed Typographic Metadata */}
                  <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#F5F5F5]/80">
                    {project.focusAreas.map((area, index) => (
                      <span key={area} className="inline-flex items-center gap-2">
                        <span>{area}</span>
                        {index < project.focusAreas.length - 1 && (
                          <span aria-hidden="true" className="text-[#D7192D]">
                            ·
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                </div>

                {/* D3 Risk Reduction / Vulnerability Trend Chart */}
                <div className="w-full md:col-span-3">
                  <ProjectTrendChart
                    metric={project.trendMetric}
                    projectId={project.id}
                    compact
                  />
                </div>

                {/* Arrow Icon */}
                <div className="flex items-center justify-end md:col-span-1">
                  <span className="inline-flex h-11 w-11 items-center justify-center border border-[#292929] text-[#F5F5F5] transition-all duration-200 group-hover:border-[#D7192D] group-hover:bg-[#D7192D]">
                    <ArrowUpRight className="h-5 w-5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Case Study Detail Modal */}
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
                  {selectedProject.number} · {selectedProject.category}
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
              <p className="text-sm leading-relaxed text-[#999999] sm:text-base">
                {selectedProject.summary}
              </p>

              <ProjectTrendChart
                metric={selectedProject.trendMetric}
                projectId={selectedProject.id}
                compact={false}
              />

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5]">
                  Methodology Highlights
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

              <div className="border-t border-[#292929] pt-5">
                <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5]">
                  Core Tooling &amp; References
                </h4>
                <p className="mt-2 text-sm text-[#999999]">
                  {selectedProject.tools.join(' · ')}
                </p>
              </div>

              <div className="border border-[#292929] bg-[#080808] p-4 text-xs leading-relaxed text-[#999999]">
                {selectedProject.scopeNote}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
