import { CheckCircle2, Compass, FileText, Radar, ShieldAlert } from 'lucide-react';
import { WORK_PROCESS, type ProcessStage } from '../data/portfolioData';

const STAGE_ICONS: Record<ProcessStage['iconName'], typeof Compass> = {
  Compass,
  Radar,
  ShieldAlert,
  FileText,
  CheckCircle2,
};

export default function WorkProcess() {
  return (
    <section id="process" className="border-b border-[#292929] bg-[#080808] py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Sticky Header */}
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-24">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D7192D]">
                Methodology
              </p>
              <h2
                data-swarm="text"
                data-swarm-label="Work Process"
                className="mt-2 font-display text-4xl font-bold uppercase tracking-tight text-[#F5F5F5] sm:text-5xl"
              >
                WORK PROCESS
              </h2>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#999999]">
                Every assessment follows a repeatable five-stage methodology designed for thorough coverage, clean evidence, and practical remediation.
              </p>
            </div>
          </div>

          {/* Right Vertical Process Timeline */}
          <div className="relative lg:col-span-8">
            {/* Vertical Timeline Rule */}
            <div
              aria-hidden="true"
              className="absolute bottom-6 left-6 top-6 w-[1px] bg-[#292929]"
            />

            <ol className="space-y-8">
              {WORK_PROCESS.map((stage) => {
                const Icon = STAGE_ICONS[stage.iconName];
                return (
                  <li
                    key={stage.number}
                    data-swarm="box"
                    data-swarm-label={`${stage.number} ${stage.title}`}
                    className="group relative flex items-start gap-6 sm:gap-8"
                  >
                    {/* Minimal Icon Node */}
                    <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center border border-[#292929] bg-[#080808] text-[#F5F5F5] transition-colors duration-200 group-hover:border-[#D7192D] group-hover:bg-[#D7192D]">
                      <Icon className="h-5 w-5" />
                    </div>

                    {/* Stage Content */}
                    <div className="flex-1 border-b border-[#292929] pb-8 group-last:border-b-0 group-last:pb-0">
                      <div className="flex items-baseline gap-3">
                        <span className="font-display text-xl font-bold tabular-nums text-[#D7192D]">
                          {stage.number}
                        </span>
                        <span aria-hidden="true" className="text-[#292929]">
                          —
                        </span>
                        <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-[#F5F5F5] sm:text-3xl">
                          {stage.title}
                        </h3>
                      </div>
                      <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[#999999] sm:text-base">
                        {stage.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
