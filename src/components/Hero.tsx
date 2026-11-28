import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowDownRight } from 'lucide-react';
import {
  FALLBACK_CYBER_ILLUSTRATION,
  WORK_PROCESS,
} from '../data/portfolioData';
import { usePortfolio } from '../context/PortfolioContext';

export default function Hero() {
  const { profile, contact, certifications, skills } = usePortfolio();
  const [imgError, setImgError] = useState(false);

  const heroImageSrc =
    profile.profileImageUrl && profile.profileImageUrl.trim()
      ? profile.profileImageUrl.trim()
      : FALLBACK_CYBER_ILLUSTRATION;

  useEffect(() => {
    setImgError(false);
  }, [heroImageSrc]);

  const locationLabel = [contact.city, contact.country]
    .map((v) => v.trim())
    .filter(Boolean)
    .join(', ');

  const enabledCertCount = certifications.filter((c) => c.isEnabled !== false).length;
  const enabledSkillCount = skills.filter((s) => s.isEnabled !== false).length;

  const heroStats = [
    { value: String(enabledCertCount).padStart(2, '0'), label: 'Certifications & Tracks' },
    { value: String(WORK_PROCESS.length).padStart(2, '0'), label: 'Methodology Stages' },
    { value: String(enabledSkillCount).padStart(2, '0'), label: 'Technical Proficiencies' },
  ];

  const initials =
    profile.fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'AF';

  const hasAboutContent =
    Boolean(profile.fullBiography.trim()) ||
    profile.areasOfInterest.length > 0 ||
    profile.personalHighlights.length > 0;

  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-[#292929] bg-[#080808] bg-security-grid"
    >
      {/* Subtle Crimson Radial Backlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#D7192D]/14 blur-[120px]"
      />

      <div className="relative mx-auto max-w-6xl px-6 py-16 md:py-24">
        {/* Main 3-Column Editorial Hero Composition */}
        <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Left Column: Handwritten Greeting, Name, Title, Intro & Availability */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="order-2 flex flex-col items-start lg:order-1 lg:col-span-5"
          >
            <span
              data-swarm="text"
              data-swarm-label="Greeting"
              className="font-script text-3xl text-[#F5F5F5] md:text-4xl"
            >
              {profile.greeting}
            </span>

            <h1
              data-swarm="text"
              data-swarm-label="Hero Title"
              className="mt-1 font-display text-5xl font-bold uppercase leading-[0.95] tracking-tight text-[#F5F5F5] sm:text-6xl md:text-7xl"
            >
              {profile.fullName}
            </h1>

            <div>
              <p
                data-swarm="text"
                data-swarm-label="Role"
                className="mt-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#D7192D] sm:text-sm"
              >
                {profile.professionalTitle}
              </p>

              <p
                data-swarm="text"
                data-swarm-label="Bio"
                className="mt-5 max-w-md text-sm leading-relaxed text-[#999999] sm:text-base"
              >
                {profile.shortIntro}
              </p>

              {profile.heroDescription && (
                <p className="mt-2.5 max-w-md text-xs leading-relaxed text-[#F5F5F5]/75">
                  {profile.heroDescription}
                </p>
              )}

              <div
                data-swarm="box"
                data-swarm-label="Availability"
                className="mt-7 w-full max-w-md border-t border-[#292929] pt-5"
              >
                <p className="text-xs uppercase tracking-[0.16em] text-[#F5F5F5]">
                  Availability
                </p>
                <p className="mt-1 text-sm text-[#999999]">
                  {profile.availability}
                  {locationLabel ? ` · ${locationLabel}` : ''}
                </p>
              </div>
            </div>
          </motion.div>

          {/* Center Column: Styled Portrait Centerpiece */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="order-1 flex items-center justify-center lg:order-2 lg:col-span-4"
          >
            <div className="relative flex aspect-square w-full max-w-[330px] items-center justify-center sm:max-w-[370px]">
              {/* Precision Concentric SVG Security Rings & Crosshairs */}
              <svg
                aria-hidden="true"
                viewBox="0 0 400 400"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <circle
                  cx="200"
                  cy="200"
                  r="192"
                  fill="none"
                  stroke="#292929"
                  strokeWidth="1"
                  strokeDasharray="4 8"
                />
                <circle
                  cx="200"
                  cy="200"
                  r="164"
                  fill="none"
                  stroke="#D7192D"
                  strokeOpacity="0.45"
                  strokeWidth="1"
                />
                <circle
                  cx="200"
                  cy="200"
                  r="136"
                  fill="none"
                  stroke="#292929"
                  strokeWidth="1"
                />
                <line x1="200" y1="0" x2="200" y2="26" stroke="#D7192D" strokeWidth="1.5" />
                <line x1="200" y1="374" x2="200" y2="400" stroke="#D7192D" strokeWidth="1.5" />
                <line x1="0" y1="200" x2="26" y2="200" stroke="#292929" strokeWidth="1" />
                <line x1="374" y1="200" x2="400" y2="200" stroke="#292929" strokeWidth="1" />
              </svg>

              {/* Portrait Container */}
              <div
                data-swarm="image"
                data-swarm-label="Portrait"
                className="relative h-[78%] w-[78%] overflow-hidden rounded-full border border-[#292929] bg-[#080808] shadow-[0_0_70px_rgba(215,25,45,0.22)]"
              >
                {!imgError ? (
                  <>
                    <img
                      src={heroImageSrc}
                      alt={`${profile.fullName} — ${profile.professionalTitle}`}
                      referrerPolicy="no-referrer"
                      onError={() => setImgError(true)}
                      style={{
                        objectPosition: profile.profileImagePosition || '50% 18%',
                        transform: `scale(${profile.profileImageZoom || 1})`,
                      }}
                      className="h-full w-full object-cover"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_center,transparent_58%,rgba(8,8,8,0.65)_100%)]"
                    />
                  </>
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#080808]">
                    <span className="font-display text-5xl font-bold tracking-wider text-[#F5F5F5]">
                      {initials}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </motion.div>

          {/* Right Column: Three Small Editorial Statistics + Scroll Cue */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="order-3 flex flex-col justify-between gap-6 border-t border-[#292929] pt-6 lg:col-span-3 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0"
          >
            <div className="grid grid-cols-3 gap-4 lg:grid-cols-1 lg:gap-6">
              {heroStats.map((stat) => (
                <div
                  key={stat.label}
                  data-swarm="box"
                  data-swarm-label={stat.value}
                  className="border-b border-[#292929] pb-4 last:border-b-0 last:pb-0"
                >
                  <p className="font-display text-3xl font-bold tabular-nums text-[#F5F5F5] sm:text-4xl">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-[0.14em] text-[#999999]">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            <a
              href="#projects"
              data-swarm="text"
              data-swarm-label="Explore"
              className="group inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5] transition-colors duration-200 hover:text-[#D7192D]"
            >
              <span>Explore Selected Work</span>
              <ArrowDownRight className="h-4 w-4 text-[#D7192D] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
            </a>
          </motion.div>
        </div>

        {/* Dynamic About Me & Highlights Editorial Strip */}
        {hasAboutContent && (
          <div className="mt-14 border-t border-[#292929] pt-10">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D7192D]">
                    {profile.aboutHeading || 'About Me'}
                  </p>
                  {profile.yearsOfExperience && (
                    <span className="border border-[#292929] bg-[#0C0C0C] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#F5F5F5]">
                      {profile.yearsOfExperience}
                    </span>
                  )}
                </div>
                {profile.fullBiography && (
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#999999]">
                    {profile.fullBiography}
                  </p>
                )}
                {profile.tagline && (
                  <p className="mt-4 border-l-2 border-[#D7192D] pl-3 text-xs italic text-[#F5F5F5]/80">
                    {profile.tagline}
                  </p>
                )}
              </div>

              <div className="space-y-5 lg:col-span-5 lg:border-l lg:border-[#292929] lg:pl-8">
                {profile.areasOfInterest.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F5F5F5]">
                      Focus Areas
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {profile.areasOfInterest.map((area) => (
                        <span
                          key={area}
                          className="border border-[#292929] bg-[#0C0C0C] px-2.5 py-1 text-[11px] uppercase tracking-wider text-[#F5F5F5]/90"
                        >
                          {area}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {profile.personalHighlights.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F5F5F5]">
                      Highlights
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs text-[#999999]">
                      {profile.personalHighlights.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span className="font-mono text-[#D7192D]">/</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
