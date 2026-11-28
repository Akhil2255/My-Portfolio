import { ArrowUp, Lock, Terminal } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';

interface FooterProps {
  onOpenTerminal: () => void;
  onOpenAdmin: () => void;
}

export default function Footer({ onOpenTerminal, onOpenAdmin }: FooterProps) {
  const { profile } = usePortfolio();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer
      data-swarm="box"
      data-swarm-label="Footer"
      className="bg-[#080808] py-10"
    >
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 sm:flex-row sm:items-center">
        <p className="font-display text-sm font-semibold uppercase tracking-[0.18em] text-[#F5F5F5]">
          {profile.fullName} &copy; 2026
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs tracking-wide text-[#999999]">
            Designed with intent / Built with curiosity
          </p>
          <button
            type="button"
            onClick={onOpenTerminal}
            className="inline-flex items-center gap-1.5 border border-[#292929] px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-[#999999] whitespace-nowrap shrink-0 transition-colors hover:border-[#D7192D] hover:text-[#F5F5F5]"
          >
            <Terminal className="h-3 w-3 text-[#D7192D]" />
            <span>Ctrl+K</span>
          </button>
          <button
            type="button"
            onClick={onOpenAdmin}
            aria-label="Admin Login"
            className="inline-flex items-center gap-1.5 border border-[#292929]/70 px-2.5 py-1 text-[11px] uppercase tracking-wider text-[#999999]/75 whitespace-nowrap shrink-0 transition-colors hover:border-[#D7192D] hover:text-[#F5F5F5]"
          >
            <Lock className="h-3 w-3" />
            <span>Admin</span>
          </button>
        </div>

        <button
          type="button"
          onClick={scrollToTop}
          className="group inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#F5F5F5] whitespace-nowrap shrink-0 transition-colors hover:text-[#D7192D] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D7192D]"
        >
          <span>Back to top</span>
          <ArrowUp className="h-3.5 w-3.5 text-[#D7192D] transition-transform duration-200 group-hover:-translate-y-0.5" />
        </button>
      </div>
    </footer>
  );
}
