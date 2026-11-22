import { useState } from 'react';
import { MotionConfig } from 'motion/react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import SelectedProjects from './components/SelectedProjects';
import EducationAndSkills from './components/EducationAndSkills';
import WorkProcess from './components/WorkProcess';
import QuotePanel from './components/QuotePanel';
import ContactSection from './components/ContactSection';
import Footer from './components/Footer';
import SwarmRebuild from './components/SwarmRebuild';
import ScrollProgressBar from './components/ScrollProgressBar';
import TerminalModal from './components/TerminalModal';

export default function App() {
  const [terminalOpen, setTerminalOpen] = useState(false);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#080808] text-[#F5F5F5]">
        <ScrollProgressBar />
        <Navbar />
        <main>
          <Hero />
          <SelectedProjects />
          <EducationAndSkills />
          <WorkProcess />
          <QuotePanel />
          <ContactSection />
        </main>
        <Footer onOpenTerminal={() => setTerminalOpen(true)} />
        <SwarmRebuild />
        <TerminalModal isOpen={terminalOpen} onOpenChange={setTerminalOpen} />
      </div>
    </MotionConfig>
  );
}
