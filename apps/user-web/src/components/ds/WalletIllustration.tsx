import { motion } from 'framer-motion';

export function WalletIllustration() {
  return (
    <div className="relative w-32 h-24 shrink-0 select-none" aria-hidden="true">
      {/* Floating Coins */}
      <motion.div
        animate={{ y: [-2, 3, -2] }}
        transition={{ repeat: Infinity, duration: 2.8, ease: 'easeInOut' }}
        className="absolute left-3 top-1 h-6 w-6 rounded-full bg-[#7ED957] border-2 border-[#14452F] flex items-center justify-center text-[10px] font-extrabold text-[#0F1412] shadow-xs"
      >
        ₹
      </motion.div>
      <motion.div
        animate={{ y: [2, -3, 2] }}
        transition={{ repeat: Infinity, duration: 3.2, ease: 'easeInOut' }}
        className="absolute right-2 top-2 h-5 w-5 rounded-full bg-[#E94F37] border-2 border-white flex items-center justify-center text-[9px] font-extrabold text-white shadow-xs"
      >
        +
      </motion.div>

      {/* Stylized Wallet SVG */}
      <motion.svg
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.45 }}
        viewBox="0 0 120 90"
        className="w-full h-full"
        fill="none"
      >
        <rect x="20" y="24" width="78" height="52" rx="14" fill="#14452F" />
        <rect x="26" y="18" width="54" height="16" rx="6" fill="#7ED957" />
        <rect x="18" y="30" width="82" height="46" rx="14" fill="#246A45" />
        <rect x="68" y="45" width="34" height="18" rx="9" fill="#0F1412" />
        <circle cx="77" cy="54" r="3.5" fill="#7ED957" />
      </motion.svg>
    </div>
  );
}
