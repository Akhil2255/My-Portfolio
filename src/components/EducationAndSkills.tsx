import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ExternalLink, FileText } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';

export default function EducationAndSkills() {
  const { education, certifications, skills, skillCategories } = usePortfolio();

  const enabledEducation = useMemo(
    () => education.filter((item) => item.isEnabled !== false),
    [education]
  );

  const enabledCertifications = useMemo(
    () => certifications.filter((item) => item.isEnabled !== false),
    [certifications]
  );

  const enabledSkills = useMemo(
    () => skills.filter((item) => item.isEnabled !== false),
    [skills]
  );

  const activeCategoryTabs = useMemo(() => {
    const counts = new Map<string, number>();
    enabledSkills.forEach((s) => {
      counts.set(s.category, (counts.get(s.category) ?? 0) + 1);
    });

    const orderedKnown = skillCategories
      .map((c) => c.name)
      .filter((name) => (counts.get(name) ?? 0) > 0);

    const extra = Array.from(counts.keys()).filter(
      (name) => !orderedKnown.includes(name)
    );

    return ['All', ...orderedKnown, ...extra];
  }, [enabledSkills, skillCategories]);

  const [activeSkillCategory, setActiveSkillCategory] = useState<string>('All');
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [hoveredSkillId, setHoveredSkillId] = useState<string | null>(null);
  const [hoveredCertId, setHoveredCertId] = useState<string | null>(null);

  useEffect(() => {
    if (!activeCategoryTabs.includes(activeSkillCategory)) {
      setActiveSkillCategory('All');
    }
  }, [activeCategoryTabs, activeSkillCategory]);

  const visibleSkills = useMemo(() => {
    if (activeSkillCategory === 'All') return enabledSkills;
    return enabledSkills.filter((s) => s.category === activeSkillCategory);
  }, [enabledSkills, activeSkillCategory]);

  useEffect(() => {
    if (visibleSkills.length === 0) {
      setSelectedSkillId(null);
      return;
    }
    if (!selectedSkillId || !visibleSkills.some((s) => s.id === selectedSkillId)) {
      setSelectedSkillId(visibleSkills[0].id);
    }
  }, [visibleSkills, selectedSkillId]);

  const displayedSkill =
    visibleSkills.find((item) => item.id === (hoveredSkillId ?? selectedSkillId)) ??
    visibleSkills[0] ??
    null;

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
              {enabledEducation.map((edu, index) => (
                <motion.div
                  key={edu.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.45,
                    delay: 0.06 + index * 0.06,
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

                  <div className="mt-2 flex items-start gap-3">
                    {edu.institutionLogoUrl && (
                      <img
                        src={edu.institutionLogoUrl}
                        alt={edu.institution}
                        className="mt-0.5 h-10 w-10 shrink-0 border border-[#292929] bg-[#0C0C0C] object-contain p-1"
                      />
                    )}
                    <div>
                      <h3 className="text-lg font-semibold text-[#F5F5F5]">{edu.degree}</h3>
                      <p className="mt-0.5 text-sm font-medium text-[#F5F5F5]/80">
                        {edu.institution}
                        {edu.location ? ` · ${edu.location}` : ''}
                      </p>
                      {(edu.courseSpecialization || edu.gradeCgpa) && (
                        <p className="mt-1 text-xs text-[#999999]">
                          {edu.courseSpecialization}
                          {edu.courseSpecialization && edu.gradeCgpa ? ' · ' : ''}
                          {edu.gradeCgpa ? `Grade: ${edu.gradeCgpa}` : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  {edu.details && (
                    <p className="mt-2.5 text-sm leading-relaxed text-[#999999]">
                      {edu.details}
                    </p>
                  )}
                </motion.div>
              ))}

              {/* Certifications */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                className="border-t border-[#292929] pt-8"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F5F5F5]">
                    Certifications
                  </h3>
                  <span className="text-[11px] text-[#999999]">Hover for details</span>
                </div>
                <div className="mt-5 space-y-3">
                  {enabledCertifications.map((cert, index) => {
                    const isHovered = hoveredCertId === cert.id;
                    return (
                      <motion.div
                        key={cert.id}
                        tabIndex={0}
                        onMouseEnter={() => setHoveredCertId(cert.id)}
                        onMouseLeave={() => setHoveredCertId(null)}
                        onFocus={() => setHoveredCertId(cert.id)}
                        onBlur={() => setHoveredCertId(null)}
                        initial={{ opacity: 0, y: 12 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{
                          duration: 0.4,
                          delay: 0.04 * index,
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
                          {cert.issueDate ? ` · ${cert.issueDate}` : ''}
                          {cert.credentialId ? ` · ID: ${cert.credentialId}` : ''}
                        </p>

                        {(cert.credentialUrl || cert.certificateFileUrl) && (
                          <div className="mt-2 flex flex-wrap gap-3">
                            {cert.credentialUrl && (
                              <a
                                href={cert.credentialUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#D7192D] hover:underline"
                              >
                                <ExternalLink className="h-3 w-3" />
                                <span>Verify Credential</span>
                              </a>
                            )}
                            {cert.certificateFileUrl && (
                              <a
                                href={cert.certificateFileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#F5F5F5] hover:text-[#D7192D] hover:underline"
                              >
                                <FileText className="h-3 w-3 text-[#D7192D]" />
                                <span>View Certificate</span>
                              </a>
                            )}
                          </div>
                        )}

                        <AnimatePresence>
                          {isHovered && cert.description && (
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

          {/* Right Column: Interactive Outlined Skill Tags & Dynamic Category Filter */}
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
              Core offensive security disciplines, assessment utilities, and engineering stack. Filter by domain or select any skill tag to view its practical context.
            </p>

            {/* Dynamic Category Filter Tabs */}
            {activeCategoryTabs.length > 2 && (
              <div
                role="tablist"
                aria-label="Filter skills by category"
                className="mt-6 flex flex-wrap gap-2"
              >
                {activeCategoryTabs.map((catName) => {
                  const active = activeSkillCategory === catName;
                  return (
                    <button
                      key={catName}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveSkillCategory(catName)}
                      className={`border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors ${
                        active
                          ? 'border-[#D7192D] bg-[#D7192D] text-[#F5F5F5]'
                          : 'border-[#292929] bg-[#0C0C0C] text-[#999999] hover:border-[#D7192D] hover:text-[#F5F5F5]'
                      }`}
                    >
                      {catName}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Small Outlined Skill Tags with Context-Aware Hover Tooltips */}
            <div className="mt-6 flex flex-wrap gap-2.5 border-t border-[#292929] pt-8">
              {visibleSkills.map((skill, index) => {
                const isSelected = skill.id === selectedSkillId;
                const isHovered = skill.id === hoveredSkillId;
                const tooltipId = `skill-tooltip-${skill.id}`;

                return (
                  <div key={skill.id} className="relative">
                    <motion.button
                      type="button"
                      onClick={() => setSelectedSkillId(skill.id)}
                      onMouseEnter={() => setHoveredSkillId(skill.id)}
                      onMouseLeave={() => setHoveredSkillId(null)}
                      onFocus={() => setHoveredSkillId(skill.id)}
                      onBlur={() => setHoveredSkillId(null)}
                      aria-pressed={isSelected}
                      aria-describedby={isHovered ? tooltipId : undefined}
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{
                        duration: 0.35,
                        delay: Math.min(index, 10) * 0.025,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className={`inline-flex items-center gap-2 border px-3.5 py-2 text-xs font-medium tracking-wide whitespace-nowrap shrink-0 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D7192D] ${
                        isHovered || isSelected
                          ? 'border-[#D7192D] bg-[#D7192D]/15 text-[#F5F5F5]'
                          : 'border-[#292929] bg-transparent text-[#999999] hover:border-[#D7192D] hover:text-[#F5F5F5]'
                      }`}
                    >
                      {skill.iconUrl && (
                        <img
                          src={skill.iconUrl}
                          alt=""
                          className="h-3.5 w-3.5 object-contain"
                        />
                      )}
                      <span>{skill.name}</span>
                    </motion.button>

                    {/* Floating Context Tooltip on Hover/Focus */}
                    <AnimatePresence>
                      {isHovered && skill.context && (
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
                            {skill.proficiencyLevel ? ` · ${skill.proficiencyLevel}` : ''}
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
            {displayedSkill && (
              <div className="mt-8 border border-[#292929] bg-[#0C0C0C] p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#F5F5F5]">
                    {displayedSkill.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    {displayedSkill.proficiencyLevel && (
                      <span className="border border-[#292929] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#999999]">
                        {displayedSkill.proficiencyLevel}
                      </span>
                    )}
                    <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D7192D]">
                      {displayedSkill.category}
                    </span>
                  </div>
                </div>
                {displayedSkill.context && (
                  <p className="mt-2.5 text-sm leading-relaxed text-[#999999]">
                    {displayedSkill.context}
                  </p>
                )}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
