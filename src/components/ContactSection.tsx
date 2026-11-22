import { useState } from 'react';
import { ArrowUpRight, Check, Copy, Mail, MapPin } from 'lucide-react';
import { PROFILE } from '../data/portfolioData';

export default function ContactSection() {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="contact" className="border-b border-[#292929] bg-[#080808] py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Column: Heading & Availability Intro */}
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D7192D]">
              Get in Touch
            </p>
            <h2
              data-swarm="text"
              data-swarm-label="Contact Heading"
              className="mt-2 font-display text-5xl font-bold uppercase leading-[0.95] tracking-tight text-[#F5F5F5] sm:text-6xl"
            >
              LET&apos;S WORK TOGETHER
            </h2>

            <p className="mt-5 max-w-md text-sm leading-relaxed text-[#999999] sm:text-base">
              {PROFILE.availability}. Reach out directly for internships, security research discussions, or entry-level opportunities.
            </p>
          </div>

          {/* Right Column: Contact Details & Social Profiles */}
          <div className="lg:col-span-7">
            <div
              data-swarm="box"
              data-swarm-label="Contact Details"
              className="divide-y divide-[#292929] border-y border-[#292929]"
            >
              {/* Email Row with mailto + Copy action */}
              <div className="flex flex-wrap items-center justify-between gap-4 py-5">
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-[#D7192D]" />
                  <div>
                    <p className="text-xs uppercase tracking-[0.16em] text-[#999999]">Email</p>
                    <a
                      href={`mailto:${PROFILE.email}`}
                      className="text-sm font-medium text-[#F5F5F5] transition-colors hover:text-[#D7192D] sm:text-base"
                    >
                      {PROFILE.email}
                    </a>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-2 border border-[#292929] px-3.5 py-2 text-xs font-medium uppercase tracking-wider text-[#F5F5F5] whitespace-nowrap shrink-0 transition-colors hover:border-[#D7192D] hover:text-[#D7192D]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#D7192D]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              {/* Location Row */}
              <div className="flex items-center gap-3 py-5">
                <MapPin className="h-4 w-4 text-[#D7192D]" />
                <div>
                  <p className="text-xs uppercase tracking-[0.16em] text-[#999999]">Location</p>
                  <p className="text-sm font-medium text-[#F5F5F5] sm:text-base">
                    {PROFILE.location}
                  </p>
                </div>
              </div>

              {/* Profiles Row */}
              <div className="flex flex-wrap items-center gap-4 py-6">
                <a
                  href={PROFILE.github}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="group inline-flex items-center gap-2 border border-[#292929] px-5 py-2.5 text-xs font-semibold uppercase tracking-widest text-[#F5F5F5] whitespace-nowrap shrink-0 transition-colors hover:border-[#D7192D] hover:bg-[#D7192D]"
                >
                  <span>GitHub</span>
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
                <a
                  href={PROFILE.linkedin}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="group inline-flex items-center gap-2 border border-[#292929] px-5 py-2.5 text-xs font-semibold uppercase tracking-widest text-[#F5F5F5] whitespace-nowrap shrink-0 transition-colors hover:border-[#D7192D] hover:bg-[#D7192D]"
                >
                  <span>LinkedIn</span>
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
