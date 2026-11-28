import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
  tone?: 'neutral' | 'positive' | 'warning' | 'danger' | 'brand';
}

const toneClasses: Record<NonNullable<StatCardProps['tone']>, string> = {
  neutral: 'bg-[#EBE3D5] text-[#344E41]',
  positive: 'bg-[#EBF0EB] text-[#344E41]',
  warning: 'bg-[#FDF3F1] text-[#C86D51]',
  danger: 'bg-[#FCE9E5] text-[#E94F37]',
  brand: 'bg-[#344E41] text-[#F5F0E6]',
};

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'neutral',
}: StatCardProps) {
  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      className="rounded-3xl bg-[#FDFBF7] border border-[#DDD3C1] p-5 shadow-[0_6px_24px_-12px_rgba(52,78,65,0.12)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6B61]">
            {title}
          </p>
          <p className="mt-2 text-2xl font-extrabold font-display text-[#1D2D25] tracking-tight tabular-nums">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-[#5A6B61]">{subtitle}</p>
          )}
        </div>
        <div
          className={`h-10 w-10 rounded-2xl flex items-center justify-center shrink-0 ${toneClasses[tone]}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </motion.div>
  );
}
