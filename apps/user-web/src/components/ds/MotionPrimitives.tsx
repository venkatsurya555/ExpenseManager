import { motion, type HTMLMotionProps } from 'framer-motion';
import type { ReactNode } from 'react';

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

export function StaggerContainer({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.06,
            delayChildren: delay,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 14 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.35, ease: brandEase },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function EditorialCard({
  children,
  className = '',
  interactive = false,
  variant = 'white',
  ...rest
}: HTMLMotionProps<'div'> & {
  interactive?: boolean;
  variant?: 'white' | 'forest' | 'obsidian' | 'mint';
}) {
  const variantClasses: Record<
    NonNullable<Parameters<typeof EditorialCard>[0]['variant']>,
    string
  > = {
    white: 'bg-white text-[#0F1412] border-[#E3EAE5]',
    forest:
      'emerald-stripes-bg text-white border-[#14452F] shadow-[0_14px_34px_-14px_rgba(20,69,47,0.55)]',
    obsidian: 'bg-[#0F1412] text-white border-[#1E2623]',
    mint: 'bg-gradient-to-br from-[#EAF4EE] via-[#F4F9F6] to-[#FFFFFF] text-[#0F1412] border-[#D5E5DC]',
  };

  return (
    <motion.div
      whileHover={interactive ? { y: -3, transition: { duration: 0.2 } } : undefined}
      whileTap={interactive ? { scale: 0.99 } : undefined}
      className={`rounded-3xl border shadow-[0_6px_26px_-14px_rgba(15,20,18,0.14)] ${variantClasses[variant]} ${className}`}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
