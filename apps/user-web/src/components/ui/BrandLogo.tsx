import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

interface BrandLogoProps {
  to?: string;
  inverted?: boolean;
}

export function BrandLogo({ to = '/', inverted = false }: BrandLogoProps) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group">
      <motion.div
        whileHover={{ rotate: -4, scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 360, damping: 20 }}
        className={`relative h-9 w-9 rounded-full flex items-center justify-center shadow-xs ${
          inverted
            ? 'bg-[#7ED957] text-[#0F1412]'
            : 'bg-[#0F1412] text-white'
        }`}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="4" y="4" width="6.5" height="6.5" rx="2" fill="currentColor" />
          <rect x="13.5" y="4" width="6.5" height="6.5" rx="2" fill="currentColor" />
          <rect x="4" y="13.5" width="6.5" height="6.5" rx="2" fill="currentColor" />
          <circle
            cx="16.75"
            cy="16.75"
            r="3.25"
            fill={inverted ? '#0F1412' : '#7ED957'}
          />
        </svg>
      </motion.div>
      <span
        className={`text-lg font-extrabold font-display tracking-tight ${
          inverted ? 'text-white' : 'text-[#0F1412]'
        }`}
      >
        Expense
        <span className={inverted ? 'text-[#7ED957]' : 'text-[#14452F]'}>
          Manager
        </span>
      </span>
    </Link>
  );
}
