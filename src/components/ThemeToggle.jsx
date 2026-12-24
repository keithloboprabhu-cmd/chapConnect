import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';
import { flushSync } from 'react-dom';
import { ease } from '../lib/motion';
import { sunset } from '../lib/sunset';

// Sunset over the hills: switching themes plays a sunset or sunrise over the
// whole page (lib/sunset.js), and in the button the sun sets behind a small ridge
// and brings the moon up from behind it; switching back reverses it. Under
// reduced motion the two simply cross-fade (MotionConfig drops the movement).
const rise = { duration: 0.45, ease: ease.out };
const set = { duration: 0.35, ease: ease.in };

export default function ThemeToggle({ className = '' }) {
  const [dark, setDark] = useState(
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    const root = document.documentElement;
    if (dark) root.classList.add('dark');
    else root.classList.remove('dark');
    try { localStorage.setItem('cc_theme', dark ? 'dark' : 'light'); } catch (e) { /* ignore */ }
  }, [dark]);

  return (
    <motion.button
      onClick={() => sunset(!dark, () => {
        document.documentElement.classList.toggle('dark', !dark);
        flushSync(() => setDark(!dark));
      })}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`theme-toggle btn btn-secondary btn-sm btn-icon ${className}`}
    >
      <span className="relative block h-5 w-5" aria-hidden="true">
        {/* The sky: the sun and moon are clipped at the ridge line. */}
        <span className="absolute inset-x-0 top-0 h-[15px] overflow-hidden">
          <motion.span
            className="absolute left-[3px] top-0 block"
            initial={false}
            animate={dark ? { y: 16, opacity: 0, transition: set } : { y: 0, opacity: 1, transition: { ...rise, delay: 0.1 } }}
          >
            <Sun className="w-3.5 h-3.5" />
          </motion.span>
          <motion.span
            className="absolute left-[3px] top-0 block"
            initial={false}
            animate={dark ? { y: 0, opacity: 1, transition: { ...rise, delay: 0.1 } } : { y: 16, opacity: 0, transition: set }}
          >
            <Moon className="w-3.5 h-3.5" />
          </motion.span>
        </span>
        <svg viewBox="0 0 20 20" className="absolute inset-0 h-5 w-5 overflow-visible" fill="none">
          <path d="M1 17.2C4 15.2 6.4 15 9 16.1C11.6 17.2 14.6 14.8 19 16.3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </span>
    </motion.button>
  );
}
