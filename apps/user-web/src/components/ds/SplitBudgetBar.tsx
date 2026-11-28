import { motion } from 'framer-motion';

interface SplitBudgetBarProps {
  spentPercent: number;
  spentLabel: string;
  remainingLabel: string;
}

export function SplitBudgetBar({
  spentPercent,
  spentLabel,
  remainingLabel,
}: SplitBudgetBarProps) {
  const clampedSpent = Math.max(8, Math.min(spentPercent, 96));
  const remainingPct = Math.max(0, 100 - spentPercent);
  const isExceeded = spentPercent > 100;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-xs font-medium text-[#5A6B61]">
        <div>
          <span className="block text-[11px] uppercase tracking-wider">Spend</span>
          <span className="text-sm font-bold text-[#0F1412] tabular-nums">
            {spentLabel}
          </span>
        </div>
        <div className="text-right">
          <span className="block text-[11px] uppercase tracking-wider">
            Remaining
          </span>
          <span
            className={`text-sm font-bold tabular-nums ${
              isExceeded ? 'text-[#E94F37]' : 'text-[#0F1412]'
            }`}
          >
            {remainingLabel}
          </span>
        </div>
      </div>

      {/* Signature Split Bar + Dot Matrix */}
      <div className="relative h-14 w-full rounded-2xl bg-[#EEF3F0] border border-[#DCE5DF] overflow-hidden flex items-center p-1.5">
        {/* Left Filled Gradient Bar */}
        <motion.div
          initial={{ width: '0%' }}
          animate={{ width: `${clampedSpent}%` }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className={`relative h-full rounded-xl flex items-center justify-end pr-1.5 ${
            isExceeded
              ? 'bg-gradient-to-r from-[#F9D6CF] via-[#E94F37]/80 to-[#C93B25]'
              : 'bg-gradient-to-r from-[#E6F0EA] via-[#6AA482] to-[#1B573A]'
          }`}
        >
          <span
            className={`h-9 min-w-9 px-2 rounded-full flex items-center justify-center text-xs font-extrabold tabular-nums text-white shadow-sm ${
              isExceeded ? 'bg-[#C93B25]' : 'bg-[#14452F]'
            }`}
          >
            {Math.round(spentPercent)}%
          </span>
        </motion.div>

        {/* Right Dotted Matrix Track */}
        <div className="flex-1 h-full dot-matrix-bg opacity-65 flex items-center pl-1.5">
          {remainingPct > 0 && (
            <motion.span
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.35, type: 'spring', stiffness: 300 }}
              className="h-9 min-w-9 px-2 rounded-full bg-[#0F1412] text-white flex items-center justify-center text-xs font-extrabold tabular-nums shadow-sm"
            >
              {String(Math.round(remainingPct)).padStart(2, '0')}%
            </motion.span>
          )}
        </div>
      </div>
    </div>
  );
}
