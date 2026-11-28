import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  BellRing,
  CheckCircle2,
  Download,
  Lock,
  PiggyBank,
  ShieldCheck,
  TrendingDown,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AnimatedNumber } from '../components/ds/AnimatedNumber';
import { brandEase } from '../components/ds/MotionPrimitives';
import { SplitBudgetBar } from '../components/ds/SplitBudgetBar';
import { PublicLayout } from '../layouts/PublicLayout';

const bentoFeatures = [
  {
    icon: PiggyBank,
    title: 'Split Dot-Matrix Budget Meter',
    description:
      'See exact spent vs. remaining capacity at a glance with animated split bars and category caps.',
    span: 'lg:col-span-2',
    forest: true,
  },
  {
    icon: BellRing,
    title: '80% & 100% Smart Alerts',
    description:
      'Timely, deduplicated notifications warn you right before overspending happens.',
    span: 'lg:col-span-1',
    forest: false,
  },
  {
    icon: Wallet,
    title: 'Grouped Daily Timeline',
    description:
      'Transactions automatically group under Today, Yesterday, and date headers with payment chips.',
    span: 'lg:col-span-1',
    forest: false,
  },
  {
    icon: BarChart3,
    title: 'Monthly Comparison & Insights',
    description:
      'Compare this month against last month across daily, weekly, and category velocity views.',
    span: 'lg:col-span-2',
    forest: false,
  },
  {
    icon: Download,
    title: 'CSV & Printable Reports',
    description:
      'Export clean monthly statements or print PDF-ready summaries anytime.',
    span: 'lg:col-span-1',
    forest: false,
  },
  {
    icon: Lock,
    title: 'Private by Architecture',
    description:
      'Firebase authentication and strict owner-only database rules protect every record.',
    span: 'lg:col-span-2',
    forest: false,
  },
];

const steps = [
  {
    step: '01',
    title: 'Set Your Monthly Ceiling',
    description:
      'Enter your pocket money or monthly budget and allocate caps per category.',
  },
  {
    step: '02',
    title: 'Log Expenses in Seconds',
    description:
      'Record UPI, card, or cash purchases and filter your timeline effortlessly.',
  },
  {
    step: '03',
    title: 'Spot Patterns & Save More',
    description:
      'Stay ahead of 80% alerts with animated comparisons and visual breakdowns.',
  },
];

const benefits = [
  'Stop running out of pocket money or salary before month-end',
  'Understand where every rupee or dollar goes each week',
  'Spot silent spending leaks across dining, shopping, and travel',
  'Build calm, measurable financial discipline month after month',
];

export function LandingPage() {
  return (
    <PublicLayout>
      {/* Mint-Sage Aura Hero */}
      <section className="relative overflow-hidden mint-aura-bg border-b border-[#DCE5DF]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: brandEase }}
              className="lg:col-span-7"
            >
              <span className="inline-flex items-center gap-2 rounded-full bg-white/80 border border-[#DCE5DF] px-4 py-1.5 text-xs font-semibold text-[#14452F] shadow-2xs">
                <ShieldCheck className="h-3.5 w-3.5 text-[#7ED957] fill-[#14452F]" />
                Smart Personal Finance &amp; Budget Discipline
              </span>

              <h1 className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-extrabold font-display tracking-tight text-[#0F1412] leading-[1.08]">
                Every rupee tracked,{' '}
                <span className="text-[#14452F] underline decoration-[#7ED957] decoration-4 underline-offset-8">
                  every budget clear.
                </span>
              </h1>

              <p className="mt-6 text-base sm:text-lg text-[#4D5E54] max-w-xl leading-relaxed">
                Designed for students, employees, and working professionals who
                want calm visibility over daily expenses, real-time category
                limits, and early warnings before overspending.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-full bg-[#0F1412] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#14452F] transition-colors shadow-md"
                  >
                    Start Tracking Free
                    <ArrowRight className="h-4 w-4 text-[#7ED957]" />
                  </Link>
                </motion.div>
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-full border border-[#DCE5DF] bg-white px-6 py-3.5 text-sm font-semibold text-[#0F1412] hover:bg-[#DCECE3]/50 transition-colors"
                  >
                    Sign In / Try Demo
                  </Link>
                </motion.div>
              </div>
            </motion.div>

            {/* Reference-Inspired Animated Preview Card */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.12, ease: brandEase }}
              className="lg:col-span-5"
            >
              <div className="rounded-[2rem] bg-white p-6 shadow-2xl border border-[#DCE5DF] space-y-5">
                <div>
                  <p className="text-xs font-semibold text-[#627369]">
                    Monthly Overview
                  </p>
                  <p className="mt-0.5 text-3xl font-extrabold font-display text-[#0F1412] tabular-nums">
                    <AnimatedNumber
                      value={25000}
                      formatter={(v) => `₹${Math.round(v).toLocaleString('en-IN')}.00`}
                    />
                  </p>
                </div>

                <SplitBudgetBar
                  spentPercent={76}
                  spentLabel="₹19,000.00"
                  remainingLabel="₹6,000.00"
                />

                <div className="rounded-2xl emerald-stripes-bg text-white p-5 relative overflow-hidden">
                  <div className="emerald-stripes-overlay absolute inset-0 pointer-events-none" />
                  <div className="relative z-10">
                    <p className="text-xs text-white/75">Remaining Capacity</p>
                    <p className="mt-1 text-2xl font-extrabold font-display tabular-nums">
                      ₹6,000.00
                    </p>
                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="inline-flex items-center rounded-full bg-[#7ED957] text-[#0F1412] px-2.5 py-0.5 font-bold">
                        -8% vs last month
                      </span>
                      <span className="text-white/80">Mostly on Food</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Bento Features */}
      <section id="features" className="py-20 bg-[#F4F7F5]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-[#14452F]">
              Core Capabilities
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold font-display text-[#0F1412] tracking-tight">
              Built for calm daily clarity, not spreadsheet fatigue
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-6">
            {bentoFeatures.map(
              ({ icon: Icon, title, description, span, forest }, idx) => (
                <motion.div
                  key={title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, delay: idx * 0.05 }}
                  whileHover={{ y: -4 }}
                  className={`${span} rounded-3xl p-7 border transition-shadow ${
                    forest
                      ? 'emerald-stripes-bg text-white border-[#14452F] shadow-lg'
                      : 'bg-white text-[#0F1412] border-[#E3EAE5] shadow-xs'
                  }`}
                >
                  <div
                    className={`h-11 w-11 rounded-2xl flex items-center justify-center ${
                      forest
                        ? 'bg-[#7ED957] text-[#0F1412]'
                        : 'bg-[#DCECE3] text-[#14452F]'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-lg font-bold font-display">{title}</h3>
                  <p
                    className={`mt-2 text-sm leading-relaxed ${
                      forest ? 'text-white/80' : 'text-[#627369]'
                    }`}
                  >
                    {description}
                  </p>
                </motion.div>
              )
            )}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="py-20 bg-white border-y border-[#E3EAE5]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-widest text-[#14452F]">
              How It Works
            </p>
            <h2 className="mt-2 text-3xl font-extrabold font-display text-[#0F1412]">
              Three mindful habits to stay under budget
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                className="rounded-3xl bg-[#F4F7F5] border border-[#DCE5DF] p-7"
              >
                <span className="inline-block text-xs font-bold text-[#0F1412] bg-[#7ED957] px-3 py-1 rounded-full">
                  STEP {item.step}
                </span>
                <h3 className="mt-5 text-lg font-bold font-display text-[#0F1412]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-[#627369] leading-relaxed">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits CTA */}
      <section id="benefits" className="py-20 bg-[#F4F7F5]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-[2.25rem] bg-[#0F1412] text-white p-8 sm:p-12 lg:p-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center shadow-xl">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 text-[#0F1412] bg-[#7ED957] px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                <TrendingDown className="h-3.5 w-3.5" />
                Why ExpenseManager
              </div>
              <h2 className="mt-4 text-3xl sm:text-4xl font-extrabold font-display tracking-tight">
                Replace month-end anxiety with effortless visibility
              </h2>
              <ul className="mt-6 space-y-3.5">
                {benefits.map((benefit) => (
                  <li
                    key={benefit}
                    className="flex items-start gap-3 text-sm text-white/80"
                  >
                    <CheckCircle2 className="h-5 w-5 text-[#7ED957] shrink-0" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-white text-[#0F1412] p-7 border border-[#E3EAE5]">
                <h3 className="text-xl font-bold font-display">
                  Ready to start your monthly ledger?
                </h3>
                <p className="mt-2 text-sm text-[#627369]">
                  Create a free account in under a minute or explore the live
                  interactive demo right away.
                </p>
                <div className="mt-6 flex flex-col gap-3">
                  <Link
                    to="/register"
                    className="rounded-full bg-[#0F1412] px-5 py-3 text-center text-sm font-semibold text-white hover:bg-[#14452F] transition-colors"
                  >
                    Create Free Account
                  </Link>
                  <Link
                    to="/login"
                    className="rounded-full border border-[#DCE5DF] px-5 py-3 text-center text-sm font-semibold text-[#0F1412] hover:bg-[#F4F7F5] transition-colors"
                  >
                    Log In to Dashboard
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
