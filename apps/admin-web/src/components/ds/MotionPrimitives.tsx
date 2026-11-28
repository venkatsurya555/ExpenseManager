import { animate, motion, type HTMLMotionProps } from 'framer-motion';
import { useEffect, useState, type ReactNode } from 'react';

export const brandEase = [0.22, 1, 0.36, 1] as const;

export function PageTransition({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: brandEase }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export type AdminCardVariant = 'white' | 'forest' | 'obsidian' | 'mint';

const cardVariants: Record<AdminCardVariant, string> = {
  white:
    'bg-white border border-[#DCE5DF] shadow-[0_8px_28px_-12px_rgba(15,20,18,0.08)]',
  forest:
    'emerald-stripes-bg text-white border border-[#14452F] shadow-[0_14px_34px_-14px_rgba(20,69,47,0.55)]',
  obsidian:
    'bg-[#0F1412] text-white border border-[#1E2A24] shadow-[0_14px_34px_-14px_rgba(15,20,18,0.5)]',
  mint:
    'bg-gradient-to-br from-[#EDF5F0] via-[#E3EFE8] to-[#DCECE3] border border-[#CFE0D6] shadow-[0_6px_22px_-10px_rgba(20,69,47,0.12)]',
};

interface AdminCardProps extends HTMLMotionProps<'div'> {
  variant?: AdminCardVariant;
}

export function AdminCard({
  children,
  variant = 'white',
  className = '',
  ...rest
}: AdminCardProps) {
  return (
    <motion.div
      className={`rounded-3xl ${cardVariants[variant]} ${className}`}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedNumber({
  value,
  formatter = (v) => Math.round(v).toLocaleString(),
  duration = 0.7,
  className = '',
}: {
  value: number;
  formatter?: (val: number) => string;
  duration?: number;
  className?: string;
}) {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    const controls = animate(displayValue, value, {
      duration,
      ease: brandEase,
      onUpdate: (latest) => setDisplayValue(latest),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, duration]);

  return (
    <span className={`tabular-nums ${className}`}>{formatter(displayValue)}</span>
  );
}
