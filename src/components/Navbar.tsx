import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';

const NAV_LINKS = [
  { label: 'Projects', href: '#projects' },
  { label: 'Education', href: '#education-skills' },
  { label: 'Process', href: '#process' },
  { label: 'Contact', href: '#contact' },
];

export default function Navbar() {
  const { profile } = usePortfolio();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#292929] bg-[#080808]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          data-swarm="text"
          data-swarm-label="Brand"
          className="font-display text-xl font-bold tracking-wider text-[#F5F5F5] whitespace-nowrap shrink-0 transition-colors duration-200 hover:text-[#D7192D] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D7192D]"
        >
          {profile.brandName}
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-8">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              data-swarm="text"
              data-swarm-label={item.label}
              className="relative text-sm font-medium text-[#999999] whitespace-nowrap shrink-0 transition-colors duration-200 hover:text-[#F5F5F5] after:absolute after:-bottom-1 after:left-0 after:h-[1px] after:w-0 after:bg-[#D7192D] after:transition-all after:duration-200 hover:after:w-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D7192D]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Primary Action + Mobile Menu Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="#contact"
            data-swarm="box"
            data-swarm-label="CTA"
            className="hidden sm:inline-flex items-center justify-center border border-[#D7192D] bg-[#D7192D] px-5 py-2 text-xs font-semibold uppercase tracking-widest text-[#F5F5F5] whitespace-nowrap shrink-0 transition-colors duration-200 hover:bg-transparent hover:text-[#F5F5F5] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D7192D]"
          >
            Get in Touch
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center border border-[#292929] text-[#F5F5F5] transition-colors duration-200 hover:border-[#D7192D] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="border-t border-[#292929] bg-[#080808] px-6 py-4 md:hidden"
        >
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="py-2 text-sm font-medium text-[#999999] transition-colors hover:text-[#F5F5F5]"
              >
                {item.label}
              </a>
            ))}
            <a
              href="#contact"
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex items-center justify-center border border-[#D7192D] bg-[#D7192D] px-4 py-2.5 text-xs font-semibold uppercase tracking-widest text-[#F5F5F5]"
            >
              Get in Touch
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
