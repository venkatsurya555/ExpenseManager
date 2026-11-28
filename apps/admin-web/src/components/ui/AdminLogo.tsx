import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

interface AdminLogoProps {
  to?: string;
  inverted?: boolean;
}

export function AdminLogo({ to = '/overview', inverted = false }: AdminLogoProps) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group">
      <motion.div
        whileHover={{ rotate: -6, scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 shadow-xs ${
          inverted
            ? 'bg-white text-[#0F1412]'
            : 'bg-[#0F1412] text-white'
        }`}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 3L4.5 6.3V11.8C4.5 16.6 7.7 20.9 12 22.1C16.3 20.9 19.5 16.6 19.5 11.8V6.3L12 3Z"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="2.7" fill="#7ED957" />
        </svg>
      </motion.div>
      <div className="leading-tight">
        <span
          className={`block text-base font-extrabold font-display tracking-tight ${
            inverted ? 'text-white' : 'text-[#0F1412]'
          }`}
        >
          Expense
          <span className={inverted ? 'text-[#7ED957]' : 'text-[#14452F]'}>
            Manager
          </span>
        </span>
        <span
          className={`block text-[10px] font-bold uppercase tracking-widest ${
            inverted ? 'text-[#8FA396]' : 'text-[#5A6A62]'
          }`}
        >
          Admin Console
        </span>
      </div>
    </Link>
  );
}
