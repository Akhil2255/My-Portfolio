import { motion, useScroll, useSpring } from 'motion/react';

export default function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 right-0 top-0 z-50 h-[2px] bg-[#292929]/50"
    >
      <motion.div
        style={{ scaleX }}
        className="h-full w-full origin-left bg-[#D7192D] shadow-[0_0_10px_rgba(215,25,45,0.65)]"
      />
    </div>
  );
}
