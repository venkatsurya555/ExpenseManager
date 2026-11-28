import { motion } from 'framer-motion';

export function JarGoldIllustration() {
  return (
    <motion.svg
      width="74"
      height="74"
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
      initial={{ opacity: 0.9 }}
      whileHover={{ scale: 1.05 }}
      transition={{ duration: 0.25 }}
    >
      <circle cx="40" cy="40" r="36" fill="#F5F0E6" fillOpacity="0.14" />
      {/* Jar Lid */}
      <rect x="26" y="16" width="28" height="7" rx="3.5" fill="#7ED957" />
      <rect x="23" y="22" width="34" height="5" rx="2.5" fill="#DCECE3" />
      {/* Glass Jar Body */}
      <rect
        x="20"
        y="27"
        width="40"
        height="39"
        rx="11"
        fill="#FFFFFF"
        fillOpacity="0.16"
        stroke="#F5F0E6"
        strokeWidth="2"
      />
      {/* Stacked Gold Coins */}
      <motion.circle
        cx="33"
        cy="53"
        r="7"
        fill="#EAB308"
        stroke="#FEF08A"
        strokeWidth="1.5"
        animate={{ y: [0, -2, 0] }}
        transition={{ repeat: Infinity, duration: 2.8, ease: 'easeInOut' }}
      />
      <motion.circle
        cx="46"
        cy="54"
        r="6.5"
        fill="#CA8A04"
        stroke="#FEF08A"
        strokeWidth="1.5"
        animate={{ y: [0, 1.5, 0] }}
        transition={{ repeat: Infinity, duration: 2.4, ease: 'easeInOut' }}
      />
      <motion.circle
        cx="40"
        cy="42"
        r="7"
        fill="#FACC15"
        stroke="#FEF9C3"
        strokeWidth="1.5"
        animate={{ y: [0, -3, 0] }}
        transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
      />
      <text
        x="40"
        y="45"
        textAnchor="middle"
        fill="#344E41"
        fontSize="8"
        fontWeight="800"
      >
        ₹
      </text>
    </motion.svg>
  );
}

export function GoldBullionIllustration() {
  return (
    <motion.svg
      width="74"
      height="74"
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
      whileHover={{ scale: 1.05 }}
      transition={{ duration: 0.25 }}
    >
      <circle cx="40" cy="40" r="36" fill="#FEF3C7" />
      {/* Gold Bar Base */}
      <motion.g
        animate={{ y: [0, -2, 0] }}
        transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
      >
        <path
          d="M17 53L25 32H55L63 53H17Z"
          fill="#EAB308"
          stroke="#A16207"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M25 32L29 27H51L55 32H25Z"
          fill="#FDE047"
          stroke="#A16207"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <text
          x="40"
          y="46"
          textAnchor="middle"
          fill="#713F12"
          fontSize="9"
          fontWeight="800"
          letterSpacing="0.5"
        >
          24K
        </text>
      </motion.g>
      {/* Sparkle */}
      <motion.path
        d="M60 20L61.8 24.2L66 26L61.8 27.8L60 32L58.2 27.8L54 26L58.2 24.2L60 20Z"
        fill="#E94F37"
        animate={{ scale: [0.85, 1.15, 0.85], opacity: [0.7, 1, 0.7] }}
        transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
      />
    </motion.svg>
  );
}

export function SilverIngotIllustration() {
  return (
    <motion.svg
      width="74"
      height="74"
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
      whileHover={{ scale: 1.05 }}
      transition={{ duration: 0.25 }}
    >
      <circle cx="40" cy="40" r="36" fill="#E9EFEA" />
      <motion.g
        animate={{ y: [0, -2, 0] }}
        transition={{ repeat: Infinity, duration: 3.2, ease: 'easeInOut' }}
      >
        <path
          d="M16 54L24 33H56L64 54H16Z"
          fill="#CBD5E1"
          stroke="#475569"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M24 33L28 28H52L56 33H24Z"
          fill="#F1F5F9"
          stroke="#475569"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <text
          x="40"
          y="47"
          textAnchor="middle"
          fill="#1E293B"
          fontSize="9"
          fontWeight="800"
        >
          999
        </text>
      </motion.g>
      <motion.circle
        cx="22"
        cy="24"
        r="3.5"
        fill="#344E41"
        animate={{ scale: [0.9, 1.2, 0.9] }}
        transition={{ repeat: Infinity, duration: 2.6 }}
      />
    </motion.svg>
  );
}

export function StockPulseIllustration() {
  return (
    <motion.svg
      width="74"
      height="74"
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
      whileHover={{ scale: 1.05 }}
      transition={{ duration: 0.25 }}
    >
      <circle cx="40" cy="40" r="36" fill="#FFFFFF" fillOpacity="0.12" />
      {/* Candlesticks */}
      <rect x="22" y="42" width="6" height="14" rx="2" fill="#7ED957" />
      <line x1="25" y1="36" x2="25" y2="58" stroke="#7ED957" strokeWidth="2" />
      <rect x="36" y="34" width="6" height="16" rx="2" fill="#E94F37" />
      <line x1="39" y1="29" x2="39" y2="53" stroke="#E94F37" strokeWidth="2" />
      <rect x="50" y="25" width="6" height="20" rx="2" fill="#7ED957" />
      <line x1="53" y1="20" x2="53" y2="49" stroke="#7ED957" strokeWidth="2" />
      {/* Rising line */}
      <motion.path
        d="M17 48L31 38L43 43L61 23"
        stroke="#F5F0E6"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0.2 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.2, ease: 'easeOut' }}
      />
    </motion.svg>
  );
}
