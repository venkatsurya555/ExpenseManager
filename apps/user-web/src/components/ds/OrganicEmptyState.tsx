import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

export function OrganicEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35 }}
      className="py-12 px-6 text-center flex flex-col items-center justify-center"
    >
      <svg
        width="124"
        height="96"
        viewBox="0 0 124 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="mb-4"
        aria-hidden="true"
      >
        <path
          d="M22 68C14 48 26 20 56 16C86 12 108 32 104 58C100 84 32 88 22 68Z"
          fill="#DCECE3"
        />
        <rect
          x="36"
          y="26"
          width="52"
          height="46"
          rx="12"
          fill="#FFFFFF"
          stroke="#14452F"
          strokeWidth="2.2"
        />
        <path
          d="M46 42H78M46 52H68"
          stroke="#14452F"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="84" cy="28" r="10" fill="#7ED957" />
        <path
          d="M84 24V32M80 28H88"
          stroke="#0F1412"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <h3 className="text-base font-bold font-display text-[#0F1412]">
        {title}
      </h3>
      <p className="mt-1.5 text-sm text-[#627369] max-w-sm">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </motion.div>
  );
}
