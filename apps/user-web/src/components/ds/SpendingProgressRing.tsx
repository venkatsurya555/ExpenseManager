import { motion } from 'framer-motion';
import { AnimatedNumber } from './AnimatedNumber';

interface SpendingProgressRingProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export function SpendingProgressRing({
  percentage,
  size = 148,
  strokeWidth = 12,
  label = 'Used',
}: SpendingProgressRingProps) {
  const clamped = Math.max(0, Math.min(percentage, 100));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const isWarning = percentage >= 80 && percentage < 100;
  const isExceeded = percentage >= 100;

  const strokeColor = isExceeded
    ? '#E94F37'
    : isWarning
      ? '#246A45'
      : '#14452F';

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E3EAE5"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <AnimatedNumber
          value={percentage}
          formatter={(v) => `${v.toFixed(1)}%`}
          className={`text-2xl font-extrabold font-display tracking-tight ${
            isExceeded ? 'text-[#E94F37]' : 'text-[#14452F]'
          }`}
        />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#627369]">
          {label}
        </span>
      </div>
    </div>
  );
}
