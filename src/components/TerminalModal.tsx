import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Terminal, X } from 'lucide-react';
import {
  WORK_PROCESS,
  type CertificationTrack,
  type ContactData,
  type EducationItem,
  type ProfileData,
  type ProjectItem,
  type SkillItem,
} from '../data/portfolioData';
import { usePortfolio } from '../context/PortfolioContext';

interface OutputLine {
  id: string;
  label?: string;
  text: string;
  accent?: boolean;
  href?: string;
  sectionId?: string;
}

interface CommandEntry {
  id: number;
  command: string;
  lines: OutputLine[];
}

interface TerminalModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

const KNOWN_COMMANDS = [
  'help',
  'whoami',
  'projects',
  'education',
  'certs',
  'skills',
  'process',
  'contact',
  'search',
  'goto',
  'clear',
  'exit',
];

const QUICK_COMMANDS = ['help', 'whoami', 'projects', 'skills', 'certs', 'contact'];

const SECTION_ANCHORS: Record<string, string> = {
  hero: '#top',
  top: '#top',
  home: '#top',
  projects: '#projects',
  education: '#education-skills',
  skills: '#education-skills',
  certs: '#education-skills',
  process: '#process',
  contact: '#contact',
};

interface SearchSource {
  projects: ProjectItem[];
  education: EducationItem[];
  certifications: CertificationTrack[];
  skills: SkillItem[];
  contact: ContactData;
}

function buildSearchResults(rawQuery: string, data: SearchSource): OutputLine[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return [{ id: 'empty-search', text: 'Usage: search <keyword> (e.g., search owasp, search liver, search python)' }];
  }

  const matches: OutputLine[] = [];

  data.projects.forEach((p, idx) => {
    const haystack = `${p.title} ${p.category} ${p.description} ${p.techTags.join(' ')}`.toLowerCase();
    if (haystack.includes(q)) {
      matches.push({
        id: `proj-${p.id}`,
        label: `Project ${String(idx + 1).padStart(2, '0')}`,
        text: `${p.title} — ${p.category}`,
        sectionId: '#projects',
      });
    }
  });

  data.education.forEach((edu, idx) => {
    const haystack = `${edu.degree} ${edu.institution} ${edu.year} ${edu.details}`.toLowerCase();
    if (haystack.includes(q)) {
      matches.push({
        id: `edu-${edu.id || idx}`,
        label: edu.level,
        text: `${edu.degree} · ${edu.institution} (${edu.year})`,
        sectionId: '#education-skills',
      });
    }
  });

  data.certifications.forEach((cert, idx) => {
    const haystack = `${cert.name} ${cert.issuer} ${cert.status} ${cert.description}`.toLowerCase();
    if (haystack.includes(q)) {
      matches.push({
        id: `cert-${cert.id || idx}`,
        label: cert.status,
        text: `${cert.name} — ${cert.issuer}`,
        sectionId: '#education-skills',
      });
    }
  });

  data.skills.forEach((skill, idx) => {
    const haystack = `${skill.name} ${skill.category} ${skill.context}`.toLowerCase();
    if (haystack.includes(q)) {
      matches.push({
        id: `skill-${skill.id || idx}`,
        label: skill.category,
        text: `${skill.name}: ${skill.context}`,
        sectionId: '#education-skills',
      });
    }
  });

  WORK_PROCESS.forEach((stage) => {
    const haystack = `${stage.number} ${stage.title} ${stage.description}`.toLowerCase();
    if (haystack.includes(q)) {
      matches.push({
        id: `proc-${stage.number}`,
        label: `Stage ${stage.number}`,
        text: `${stage.title} — ${stage.description}`,
        sectionId: '#process',
      });
    }
  });

  const locationStr = [data.contact.city, data.contact.country].filter(Boolean).join(', ');
  if (
    `${data.contact.email} ${data.contact.githubUrl} ${data.contact.linkedinUrl} ${locationStr}`
      .toLowerCase()
      .includes(q)
  ) {
    matches.push({
      id: 'contact-match',
      label: 'Contact',
      text: `${data.contact.email}${locationStr ? ` · ${locationStr}` : ''}`,
      sectionId: '#contact',
    });
  }

  if (matches.length === 0) {
    return [
      {
        id: 'no-match',
        text: `No portfolio entries matched "${rawQuery}". Type "help" for available commands.`,
      },
    ];
  }

  return [
    {
      id: 'match-count',
      text: `Found ${matches.length} matching ${matches.length === 1 ? 'entry' : 'entries'}:`,
      accent: true,
    },
    ...matches,
  ];
}

function buildWhoamiLines(profile: ProfileData, contact: ContactData): OutputLine[] {
  const locationStr = [contact.city, contact.country].filter(Boolean).join(', ');
  return [
    { id: 'w1', label: 'Name', text: profile.fullName, accent: true },
    { id: 'w2', label: 'Role', text: profile.professionalTitle },
    ...(locationStr ? [{ id: 'w3', label: 'Location', text: locationStr }] : []),
    { id: 'w4', label: 'Status', text: profile.availability },
    { id: 'w5', label: 'Bio', text: profile.shortIntro },
  ];
}

export default function TerminalModal({ isOpen, onOpenChange }: TerminalModalProps) {
  const { projects, profile, contact, education, certifications, skills } = usePortfolio();

  const enabledEducation = education.filter((e) => e.isEnabled !== false);
  const enabledCertifications = certifications.filter((c) => c.isEnabled !== false);
  const enabledSkills = skills.filter((s) => s.isEnabled !== false);

  const [input, setInput] = useState('');
  const [entries, setEntries] = useState<CommandEntry[]>([
    {
      id: 0,
      command: 'help',
      lines: [
        { id: 'intro', text: 'Portfolio CLI ready. Type a command or any keyword to search.', accent: true },
        { id: 'h1', label: 'whoami', text: 'Profile, role, location, and availability' },
        { id: 'h2', label: 'projects', text: 'Selected projects and applied engineering work' },
        { id: 'h3', label: 'education', text: 'Academic degrees & qualifications' },
        { id: 'h4', label: 'certs', text: 'Certifications & training tracks' },
        { id: 'h5', label: 'skills', text: 'List skills (or filter: skills owasp)' },
        { id: 'h6', label: 'process', text: '5-stage security methodology' },
        { id: 'h7', label: 'contact', text: 'Email, GitHub, LinkedIn links' },
        { id: 'h8', label: 'search <term>', text: 'Search across all portfolio sections' },
        { id: 'h9', label: 'goto <section>', text: 'Jump to hero | projects | education | process | contact' },
      ],
    },
  ]);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const closeModal = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  const jumpToSection = useCallback(
    (hash: string) => {
      closeModal();
      const target = document.querySelector(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [closeModal]
  );

  // Global Ctrl+K / Cmd+K and Escape shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!isOpen);
      } else if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        closeModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [closeModal, isOpen, onOpenChange]);

  // Auto-focus input when opened
  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 40);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  // Keep terminal scrolled to bottom on new output
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [entries]);

  const executeCommand = useCallback(
    (rawCommand: string) => {
      const trimmed = rawCommand.trim();
      if (!trimmed) return;

      const lower = trimmed.toLowerCase();
      const [cmd] = lower.split(/\s+/);
      const arg = trimmed.slice(cmd.length).trim();

      setHistory((prev) => [trimmed, ...prev.slice(0, 29)]);
      setHistoryIdx(-1);
      setInput('');

      if (cmd === 'clear') {
        setEntries([]);
        return;
      }

      if (cmd === 'exit' || cmd === 'quit') {
        closeModal();
        return;
      }

      if (cmd === 'goto' || cmd === 'cd') {
        const destKey = arg.toLowerCase();
        const hash = SECTION_ANCHORS[destKey];
        if (hash) {
          jumpToSection(hash);
          return;
        }
        setEntries((prev) => [
          ...prev,
          {
            id: Date.now(),
            command: trimmed,
            lines: [
              {
                id: 'goto-err',
                text: `Unknown section "${arg}". Try: goto hero, projects, education, process, contact`,
              },
            ],
          },
        ]);
        return;
      }

      let lines: OutputLine[] = [];

      if (cmd === 'help' || cmd === '?') {
        lines = [
          { id: 'h-who', label: 'whoami', text: 'Profile, role, location, and availability' },
          { id: 'h-proj', label: 'projects', text: 'Selected project modules' },
          { id: 'h-edu', label: 'education', text: 'Academic degrees & qualifications' },
          { id: 'h-cert', label: 'certs', text: 'Certifications & training tracks' },
          { id: 'h-skill', label: 'skills [filter]', text: 'List or filter technical skills' },
          { id: 'h-proc', label: 'process', text: '5-stage penetration testing workflow' },
          { id: 'h-cont', label: 'contact', text: 'Email, GitHub, and LinkedIn' },
          { id: 'h-srch', label: 'search <keyword>', text: 'Full-text search across portfolio' },
          { id: 'h-goto', label: 'goto <section>', text: 'Scroll directly to any section' },
          { id: 'h-clr', label: 'clear / exit', text: 'Clear terminal or close (Esc)' },
        ];
      } else if (cmd === 'whoami' || cmd === 'about') {
        lines = buildWhoamiLines(profile, contact);
      } else if (cmd === 'projects' || cmd === 'ls') {
        lines = [
          {
            id: 'p-head',
            text: `Selected Projects (${projects.length} total):`,
            accent: true,
          },
          ...projects.map((p, idx) => ({
            id: p.id,
            label: String(idx + 1).padStart(2, '0'),
            text: `${p.title} [${p.category}]${p.techTags.length ? ` (${p.techTags.join(', ')})` : ''}`,
            sectionId: '#projects',
          })),
        ];
      } else if (cmd === 'education' || cmd === 'edu') {
        lines = enabledEducation.map((e, idx) => ({
          id: `edu-${e.id || idx}`,
          label: e.year,
          text: `${e.degree} — ${e.institution}`,
          sectionId: '#education-skills',
        }));
      } else if (cmd === 'certs' || cmd === 'certifications') {
        lines = enabledCertifications.map((c, idx) => ({
          id: `cert-${c.id || idx}`,
          label: c.status,
          text: `${c.name} (${c.issuer})`,
          sectionId: '#education-skills',
        }));
      } else if (cmd === 'skills') {
        const filtered = arg
          ? enabledSkills.filter((s) =>
              `${s.name} ${s.category} ${s.context}`.toLowerCase().includes(arg.toLowerCase())
            )
          : enabledSkills;

        lines =
          filtered.length > 0
            ? filtered.map((s, idx) => ({
                id: `sk-${s.id || idx}`,
                label: s.category,
                text: `${s.name} — ${s.context}`,
                sectionId: '#education-skills',
              }))
            : [{ id: 'sk-none', text: `No skills matched "${arg}".` }];
      } else if (cmd === 'process' || cmd === 'methodology') {
        lines = WORK_PROCESS.map((stage) => ({
          id: `st-${stage.number}`,
          label: `${stage.number} ${stage.title}`,
          text: stage.description,
          sectionId: '#process',
        }));
      } else if (cmd === 'contact') {
        const locationStr = [contact.city, contact.country].filter(Boolean).join(', ');
        lines = [
          {
            id: 'c-mail',
            label: 'Email',
            text: contact.email,
            href: `mailto:${contact.email}`,
          },
          ...(contact.githubUrl
            ? [
                {
                  id: 'c-git',
                  label: 'GitHub',
                  text: contact.githubUrl,
                  href: contact.githubUrl,
                },
              ]
            : []),
          ...(contact.linkedinUrl
            ? [
                {
                  id: 'c-li',
                  label: 'LinkedIn',
                  text: contact.linkedinUrl,
                  href: contact.linkedinUrl,
                },
              ]
            : []),
          ...(locationStr
            ? [
                {
                  id: 'c-loc',
                  label: 'Location',
                  text: locationStr,
                  sectionId: '#contact',
                },
              ]
            : []),
        ];
      } else if (cmd === 'search' || cmd === 'find' || cmd === 'grep') {
        lines = buildSearchResults(arg, {
          projects,
          education: enabledEducation,
          certifications: enabledCertifications,
          skills: enabledSkills,
          contact,
        });
      } else {
        lines = buildSearchResults(trimmed, {
          projects,
          education: enabledEducation,
          certifications: enabledCertifications,
          skills: enabledSkills,
          contact,
        });
      }

      setEntries((prev) => [
        ...prev,
        { id: Date.now() + Math.random(), command: trimmed, lines },
      ]);
    },
    [
      closeModal,
      contact,
      enabledCertifications,
      enabledEducation,
      enabledSkills,
      jumpToSection,
      profile,
      projects,
    ]
  );

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const nextIdx = Math.min(history.length - 1, historyIdx + 1);
      setHistoryIdx(nextIdx);
      setInput(history[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setInput('');
      } else {
        const nextIdx = historyIdx - 1;
        setHistoryIdx(nextIdx);
        setInput(history[nextIdx]);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const val = input.trim().toLowerCase();
      if (!val) return;
      const match = KNOWN_COMMANDS.find((c) => c.startsWith(val));
      if (match) setInput(match);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Portfolio Command Terminal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={closeModal}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/80 px-4 pt-16 backdrop-blur-sm sm:pt-24"
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[75vh] w-full max-w-2xl flex-col overflow-hidden border border-[#292929] bg-[#080808] shadow-[0_24px_80px_rgba(0,0,0,0.95)]"
          >
            {/* Terminal Title Bar */}
            <div className="flex items-center justify-between border-b border-[#292929] bg-[#0C0C0C] px-4 py-3">
              <div className="flex items-center gap-2.5 font-mono text-xs uppercase tracking-wider text-[#F5F5F5]">
                <Terminal className="h-4 w-4 text-[#D7192D]" />
                <span>akhilfrancis — cli search</span>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close terminal"
                className="inline-flex h-7 items-center gap-1.5 border border-[#292929] px-2 text-[11px] font-mono uppercase tracking-wider text-[#999999] transition-colors hover:border-[#D7192D] hover:text-[#F5F5F5]"
              >
                <span>ESC</span>
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Output History */}
            <div
              ref={scrollContainerRef}
              className="flex-1 space-y-5 overflow-y-auto px-5 py-4 font-mono text-xs leading-relaxed"
            >
              {entries.map((entry) => (
                <div key={entry.id} className="space-y-2">
                  <div className="flex items-center gap-2 text-[#F5F5F5]">
                    <span className="font-bold text-[#D7192D]">$</span>
                    <span>{entry.command}</span>
                  </div>
                  <div className="space-y-1.5 border-l border-[#292929] pl-3">
                    {entry.lines.map((line) => (
                      <div key={line.id} className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="flex flex-wrap items-baseline gap-2">
                          {line.label && (
                            <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-[#D7192D]">
                              [{line.label}]
                            </span>
                          )}
                          {line.href ? (
                            <a
                              href={line.href}
                              target={line.href.startsWith('http') ? '_blank' : undefined}
                              rel={line.href.startsWith('http') ? 'noreferrer noopener' : undefined}
                              className="inline-flex items-center gap-1 text-[#F5F5F5] underline decoration-[#292929] underline-offset-4 transition-colors hover:text-[#D7192D]"
                            >
                              <span>{line.text}</span>
                              <ArrowUpRight className="h-3 w-3" />
                            </a>
                          ) : (
                            <span className={line.accent ? 'text-[#F5F5F5]' : 'text-[#999999]'}>
                              {line.text}
                            </span>
                          )}
                        </div>
                        {line.sectionId && (
                          <button
                            type="button"
                            onClick={() => jumpToSection(line.sectionId!)}
                            className="shrink-0 text-[10px] uppercase tracking-widest text-[#F5F5F5] underline decoration-[#D7192D]/60 underline-offset-4 transition-colors hover:text-[#D7192D]"
                          >
                            Jump
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Command Suggestions + Prompt Input */}
            <div className="border-t border-[#292929] bg-[#0C0C0C] px-4 py-3">
              <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                {QUICK_COMMANDS.map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => executeCommand(cmd)}
                    className="border border-[#292929] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#999999] transition-colors hover:border-[#D7192D] hover:text-[#F5F5F5]"
                  >
                    {cmd}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  executeCommand(input);
                }}
                className="flex items-center gap-2 border border-[#292929] bg-[#080808] px-3 py-2 focus-within:border-[#D7192D]"
              >
                <span className="font-mono text-xs font-bold text-[#D7192D]">
                  akhil@sec:~$
                </span>
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleInputKeyDown}
                  placeholder="Type a command or search keyword (e.g. owasp, liver, certs)..."
                  aria-label="Terminal command input"
                  className="w-full bg-transparent font-mono text-xs text-[#F5F5F5] placeholder-[#999999]/60 focus:outline-none"
                />
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
