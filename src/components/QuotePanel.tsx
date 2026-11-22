import { QUOTE_DATA } from '../data/portfolioData';

export default function QuotePanel() {
  return (
    <section
      aria-label="Security Philosophy"
      className="border-b border-[#292929] bg-[#080808] py-16 md:py-24"
    >
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          {/* Left Editorial Framing */}
          <div className="flex flex-col justify-between lg:col-span-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D7192D]">
                Perspective
              </p>
              <h2
                data-swarm="text"
                data-swarm-label="Perspective"
                className="mt-2 font-display text-3xl font-bold uppercase tracking-tight text-[#F5F5F5] sm:text-4xl"
              >
                CURIOSITY WITH INTENT
              </h2>
            </div>
            <p className="mt-6 max-w-xs text-sm leading-relaxed text-[#999999]">
              Resilience comes from understanding systems deeply enough to question every assumption.
            </p>
          </div>

          {/* Right Bold Crimson Gradient Panel */}
          <div
            data-swarm="box"
            data-swarm-label="Quote Panel"
            className="relative overflow-hidden bg-gradient-to-br from-[#D7192D] via-[#B41224] to-[#6E0914] p-8 sm:p-12 lg:col-span-8 lg:p-14"
          >
            {/* Subtle Architectural Hairline Accent */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-6 top-6 h-16 w-16 border-r border-t border-white/25"
            />

            <blockquote className="relative z-10">
              <p className="font-display text-3xl font-bold uppercase leading-[1.08] tracking-tight text-[#F5F5F5] sm:text-4xl md:text-5xl text-balance">
                &ldquo;{QUOTE_DATA.quote}&rdquo;
              </p>
            </blockquote>

            {/* Handwritten Signature */}
            <div className="mt-8 flex flex-col items-end">
              <span className="font-script text-4xl font-semibold text-[#F5F5F5] sm:text-5xl">
                {QUOTE_DATA.signature}
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 120 12"
                className="mt-1 h-3 w-24 text-[#F5F5F5]/75"
                fill="none"
              >
                <path
                  d="M2 9 C34 2, 74 3, 118 7"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
