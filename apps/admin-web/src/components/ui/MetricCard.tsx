import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { AnimatedNumber } from '../ds/MotionPrimitives';

interface MetricCardProps {
  title: string;
  value: number;
  formatter?: (val: number) => string;
  subtitle?: string;
  icon: LucideIcon;
  tone?: 'brand' | 'positive' | 'warning' | 'danger' | 'neutral';
}

const toneClasses: Record<NonNullable<MetricCardProps['tone']>, string> = {
  brand: 'bg-[#0F1412] text-[#7ED957]',
  positive: 'bg-[#E5F7DC] text-[#14452F]',
  warning: 'bg-[#FDF0ED] text-[#E94F37]',
  danger: 'bg-[#FCE9E5] text-[#E94F37]',
  neutral: 'bg-[#EDF3EF] text-[#14452F]',
};

export function MetricCard({
  title,
  value,
  formatter,
  subtitle,
  icon: Icon,
  tone = 'neutral',
}: MetricCardProps) {
  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      className="rounded-3xl bg-white border border-[#DCE5DF] p-5 shadow-[0_8px_28px_-12px_rgba(15,20,18,0.08)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6A62]">
            {title}
          </p>
          <p className="mt-2 text-2xl font-extrabold font-display text-[#0F1412] tracking-tight">
            <AnimatedNumber value={value} formatter={formatter} />
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-[#5A6A62]">{subtitle}</p>
          )}
        </div>
        <div
          className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${toneClasses[tone]}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </motion.div>
  );
}
