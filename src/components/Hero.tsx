import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowDownRight } from 'lucide-react';
import { PROFILE } from '../data/portfolioData';

export default function Hero() {
  const [imgError, setImgError] = useState(false);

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
              {PROFILE.greeting}
            </span>

            <h1
              data-swarm="text"
              data-swarm-label="Hero Title"
              className="mt-1 font-display text-5xl font-bold uppercase leading-[0.95] tracking-tight text-[#F5F5F5] sm:text-6xl md:text-7xl"
            >
              {PROFILE.fullName}
            </h1>

            <div>
              <p
                data-swarm="text"
                data-swarm-label="Role"
                className="mt-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#D7192D] sm:text-sm"
              >
                {PROFILE.role}
              </p>

              <p
                data-swarm="text"
                data-swarm-label="Bio"
                className="mt-5 max-w-md text-sm leading-relaxed text-[#999999] sm:text-base"
              >
                {PROFILE.intro}
              </p>

              <div
                data-swarm="box"
                data-swarm-label="Availability"
                className="mt-7 border-t border-[#292929] pt-5 w-full max-w-md"
              >
                <p className="text-xs uppercase tracking-[0.16em] text-[#F5F5F5]">
                  Availability
                </p>
                <p className="mt-1 text-sm text-[#999999]">
                  {PROFILE.availability} · {PROFILE.location}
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
                      src="/src/assets/images/akhil_hero_portrait_1795335951148.jpg"
                      alt="Akhil Francis — Penetration Tester & Security Enthusiast"
                      referrerPolicy="no-referrer"
                      onError={() => setImgError(true)}
                      className="h-full w-full object-cover object-[50%_18%]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_center,transparent_58%,rgba(8,8,8,0.65)_100%)]"
                    />
                  </>
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#080808]">
                    <span className="font-display text-5xl font-bold tracking-wider text-[#F5F5F5]">
                      AF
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
              {PROFILE.heroStats.map((stat) => (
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
      </div>
    </section>
  );
}
