import { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { spring } from '../../lib/motion';

/**
 * A single choice from a short row, with the selection drawn as a pill that
 * slides to the option you pick. Pattern after Motion Primitives' Animated
 * Background / Animated Tabs
 * (https://21st.dev/@ibelick/components/animated-background.md), rebuilt in
 * our styles.
 *
 * Two looks:
 * - `tabs`: the navy pill in a bluff-coloured track.
 *   Rendered as a tablist; arrow keys, Home and End move the selection.
 * - `chips`: our toggle chips, where the ink fill slides between them
 *   (News topics). Rendered as pressed buttons in a group.
 *
 * options: [{ value, label }]
 */
export default function SegmentedControl({ options, value, onChange, label, look = 'tabs', className = '' }) {
  const reduce = useReducedMotion();
  const pillId = useId();
  const tabs = look === 'tabs';

  const onKeyDown = (e) => {
    if (!tabs) return;
    const i = options.findIndex((o) => o.value === value);
    let next = null;
    if (e.key === 'ArrowRight') next = (i + 1) % options.length;
    if (e.key === 'ArrowLeft') next = (i - 1 + options.length) % options.length;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = options.length - 1;
    if (next !== null) {
      e.preventDefault();
      onChange(options[next].value);
      e.currentTarget.querySelectorAll('button')[next]?.focus();
    }
  };

  const pillTransition = reduce ? { duration: 0 } : spring.snappy;

  return (
    <div
      role={tabs ? 'tablist' : 'group'}
      aria-label={label}
      onKeyDown={onKeyDown}
      className={tabs ? `flex p-1 gap-1 bg-[#E6DAC0] dark:bg-sunken rounded-md ${className}` : `flex flex-wrap gap-2 ${className}`}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role={tabs ? 'tab' : undefined}
            aria-selected={tabs ? on : undefined}
            aria-pressed={tabs ? undefined : on}
            tabIndex={tabs ? (on ? 0 : -1) : undefined}
            onClick={() => onChange(o.value)}
            className={tabs
              ? `relative isolate min-h-11 min-w-[110px] px-4 rounded font-bold cursor-pointer transition-colors duration-200 ${on ? 'text-[#F4EEE1]' : 'text-ink-muted hover:text-ink'}`
              : `chip chip-slide relative isolate ${on ? 'chip-slide-on' : ''}`}
          >
            {on && (
              <motion.span
                layoutId={pillId}
                aria-hidden="true"
                transition={pillTransition}
                className={tabs ? 'absolute inset-0 -z-10 rounded bg-[#102047]' : 'absolute -inset-[1.5px] -z-10 rounded-[inherit] bg-ink'}
              />
            )}
            <span>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
