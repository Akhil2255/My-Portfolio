import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { EDUCATION_DATA, CERTIFICATION_TRACKS, SKILLS_DATA } from '../data/portfolioData';

export default function EducationAndSkills() {
  const [selectedSkillName, setSelectedSkillName] = useState<string>(SKILLS_DATA[0].name);
  const [hoveredSkillName, setHoveredSkillName] = useState<string | null>(null);
  const [hoveredCertName, setHoveredCertName] = useState<string | null>(null);

  const displayedSkillName = hoveredSkillName ?? selectedSkillName;
  const displayedSkill =
    SKILLS_DATA.find((item) => item.name === displayedSkillName) ?? SKILLS_DATA[0];

  return (
    <section
      id="education-skills"
      className="border-b border-[#292929] bg-[#080808] py-20 md:py-28"
    >
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Column: Education & Certifications */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D7192D]">
              Academic Foundation
            </p>
            <h2
              data-swarm="text"
              data-swarm-label="Education"
              className="mt-2 font-display text-4xl font-bold uppercase tracking-tight text-[#F5F5F5] sm:text-5xl"
            >
              EDUCATION
            </h2>

            <div className="mt-8 space-y-7 border-t border-[#292929] pt-8">
              {EDUCATION_DATA.map((edu, index) => (
                <motion.div
                  key={edu.degree}
                  data-swarm="box"
                  data-swarm-label={edu.level}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.45,
                    delay: 0.08 + index * 0.08,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="border-b border-[#292929] pb-6 last:border-b-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#999999]">
                      {edu.level}
                    </span>
                    <span className="shrink-0 text-xs font-semibold tabular-nums uppercase tracking-widest text-[#D7192D]">
                      {edu.year}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-lg font-semibold text-[#F5F5F5]">
                    {edu.degree}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-[#F5F5F5]/80">
                    {edu.institution}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#999999]">
                    {edu.details}
                  </p>
                </motion.div>
              ))}

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="border-t border-[#292929] pt-8"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F5F5F5]">
                    Certifications
                  </h3>
                  <span className="text-[11px] text-[#999999]">
                    Hover for details
                  </span>
                </div>
                <div className="mt-5 space-y-3">
                  {CERTIFICATION_TRACKS.map((cert, index) => {
                    const isHovered = hoveredCertName === cert.name;
                    return (
                      <motion.div
                        key={cert.name}
                        data-swarm="box"
                        data-swarm-label={cert.status}
                        tabIndex={0}
                        onMouseEnter={() => setHoveredCertName(cert.name)}
                        onMouseLeave={() => setHoveredCertName(null)}
                        onFocus={() => setHoveredCertName(cert.name)}
                        onBlur={() => setHoveredCertName(null)}
                        initial={{ opacity: 0, y: 12 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{
                          duration: 0.4,
                          delay: 0.05 * index,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className={`relative border-b border-[#292929] pb-3.5 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D7192D] last:border-b-0 last:pb-0 ${
                          isHovered ? 'border-[#D7192D]/60' : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p
                            className={`text-sm font-semibold transition-colors duration-200 ${
                              isHovered ? 'text-[#D7192D]' : 'text-[#F5F5F5]'
                            }`}
                          >
                            {cert.name}
                          </p>
                          <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-[#D7192D]">
                            {cert.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs uppercase tracking-[0.14em] text-[#999999]">
                          {cert.issuer}
                        </p>

                        {/* Context-aware hover description */}
                        <AnimatePresence>
                          {isHovered && (
                            <motion.p
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: 2 }}
                              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                              className="mt-2 border border-[#292929] bg-[#0C0C0C] px-3 py-2 text-xs leading-relaxed text-[#F5F5F5]/90"
                            >
                              {cert.description}
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            </div>
          </motion.div>

          {/* Right Column: Interactive Outlined Skill Tags */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 lg:border-l lg:border-[#292929] lg:pl-16"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D7192D]">
              Technical Capabilities
            </p>
            <h2
              data-swarm="text"
              data-swarm-label="Skills & Tooling"
              className="mt-2 font-display text-4xl font-bold uppercase tracking-tight text-[#F5F5F5] sm:text-5xl"
            >
              SKILLS &amp; TOOLING
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#999999]">
              Core offensive security disciplines, assessment utilities, and reporting practices. Hover or select any skill tag to view its practical security context.
            </p>

            {/* Small Outlined Skill Tags with Context-Aware Hover Tooltips */}
            <div className="mt-8 flex flex-wrap gap-2.5 border-t border-[#292929] pt-8">
              {SKILLS_DATA.map((skill, index) => {
                const isSelected = skill.name === selectedSkillName;
                const isHovered = skill.name === hoveredSkillName;
                const tooltipId = `skill-tooltip-${index}`;

                return (
                  <div
                    key={skill.name}
                    data-swarm="box"
                    data-swarm-label={skill.category}
                    className="relative"
                  >
                    <motion.button
                      type="button"
                      onClick={() => setSelectedSkillName(skill.name)}
                      onMouseEnter={() => setHoveredSkillName(skill.name)}
                      onMouseLeave={() => setHoveredSkillName(null)}
                      onFocus={() => setHoveredSkillName(skill.name)}
                      onBlur={() => setHoveredSkillName(null)}
                      aria-pressed={isSelected}
                      aria-describedby={isHovered ? tooltipId : undefined}
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{
                        duration: 0.35,
                        delay: 0.03 * index,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className={`border px-3.5 py-2 text-xs font-medium tracking-wide whitespace-nowrap shrink-0 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D7192D] ${
                        isHovered || isSelected
                          ? 'border-[#D7192D] bg-[#D7192D]/15 text-[#F5F5F5]'
                          : 'border-[#292929] bg-transparent text-[#999999] hover:border-[#D7192D] hover:text-[#F5F5F5]'
                      }`}
                    >
                      {skill.name}
                    </motion.button>

                    {/* Floating Context Tooltip on Hover/Focus */}
                    <AnimatePresence>
                      {isHovered && (
                        <motion.div
                          id={tooltipId}
                          role="tooltip"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 4 }}
                          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                          className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2.5 hidden w-64 -translate-x-1/2 border border-[#D7192D]/70 bg-[#0C0C0C] p-3 shadow-[0_12px_32px_rgba(0,0,0,0.9)] sm:block"
                        >
                          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#D7192D]">
                            {skill.category}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-[#F5F5F5]">
                            {skill.context}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>

            {/* Live Hover / Selected Skill Context Detail Box */}
            <motion.div
              data-swarm="box"
              data-swarm-label="Skill Context"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="mt-8 border border-[#292929] bg-[#0C0C0C] p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-[#F5F5F5]">
                  {displayedSkill.name}
                </h3>
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D7192D]">
                  {displayedSkill.category}
                </span>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-[#999999]">
                {displayedSkill.context}
              </p>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
