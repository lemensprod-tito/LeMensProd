import { motion } from "framer-motion";
import { staggerContainer, fadeInUp, widthReveal } from "../../config/animations";

export const glass = "bg-white rounded-2xl md:rounded-[2rem] shadow-sm";
export const btn = "w-full md:w-auto px-10 py-4 rounded-xl md:rounded-2xl bg-neutral-900 text-white font-bold uppercase tracking-widest text-[0.65rem] md:text-xs transition hover:bg-neutral-700 active:scale-[0.98] disabled:opacity-30 disabled:cursor-not-allowed";
export const label = "block text-[0.65rem] md:text-xs text-neutral-500 uppercase tracking-widest font-bold";

export const Title = ({ children, sub }) => (
  <motion.div className="mb-8 md:mb-10" initial="hidden" animate="visible" variants={staggerContainer}>
    <motion.h1 className="font-light text-2xl md:text-4xl uppercase tracking-[0.15em] md:tracking-[0.2em] text-neutral-900" variants={fadeInUp}>{children}</motion.h1>
    <motion.div className="h-[2px] bg-neutral-900 mt-4 md:mt-6" variants={widthReveal} />
    {sub && <motion.p className="mt-5 text-sm md:text-base text-neutral-600 max-w-xl" variants={fadeInUp}>{sub}</motion.p>}
  </motion.div>
);

export const Check = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={`${className} shrink-0`} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
);
