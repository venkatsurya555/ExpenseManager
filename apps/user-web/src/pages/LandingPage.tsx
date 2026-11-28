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
import { PublicLayout } from '../layouts/PublicLayout';

const features = [
  {
    icon: PiggyBank,
    title: 'Monthly & Category Budgets',
    description:
      'Set an overall monthly spending cap and optional limits per category like Food, Travel, and Shopping.',
  },
  {
    icon: Wallet,
    title: 'Fast Daily Expense Logging',
    description:
      'Record expenses in seconds with amount, category, payment method, and optional notes.',
  },
  {
    icon: BellRing,
    title: 'Smart Budget Alerts',
    description:
      'Get timely notifications at 80% and 100% utilization so you never accidentally overspend.',
  },
  {
    icon: BarChart3,
    title: 'Visual Spending Analytics',
    description:
      'Explore daily, weekly, and monthly trends plus category breakdowns in clean charts.',
  },
  {
    icon: Download,
    title: 'Exportable Monthly Reports',
    description:
      'Compare month-over-month progress and download structured expense reports anytime.',
  },
  {
    icon: Lock,
    title: 'Private & Secure by Design',
    description:
      'Your personal financial records stay isolated to your account with strong authentication.',
  },
];

const steps = [
  {
    step: '01',
    title: 'Set Your Monthly Budget',
    description:
      'Enter your pocket money or monthly spending limit and optionally allocate caps per category.',
  },
  {
    step: '02',
    title: 'Track Daily Expenses',
    description:
      'Log every UPI, card, or cash purchase in seconds and filter your history whenever needed.',
  },
  {
    step: '03',
    title: 'Review Trends & Save More',
    description:
      'Spot overspending early with 80% alerts, visual charts, and monthly comparisons.',
  },
];

const benefits = [
  'Stop running out of pocket money or salary before month-end',
  'See exactly where every rupee or dollar goes each week',
  'Spot silent spending leaks across dining, travel, and shopping',
  'Build consistent savings habits with clear utilization targets',
];

export function LandingPage() {
  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-900 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full bg-blue-500/15 border border-blue-400/30 px-3.5 py-1 text-xs font-semibold text-blue-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Personal Budget &amp; Expense Discipline
              </span>
              <h1 className="mt-5 text-4xl sm:text-5xl font-bold tracking-tight leading-tight">
                Know where your money goes before the month ends.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                ExpenseManager helps college students, employees, and working
                professionals set realistic monthly budgets, log daily expenses in
                seconds, and receive early warnings before overspending happens.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-500 transition-colors"
                >
                  Start Tracking Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-6 py-3 text-sm font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
                >
                  Sign In / Try Demo
                </Link>
              </div>
            </div>

            {/* Clean Financial Snapshot Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-white text-slate-900 p-6 shadow-2xl border border-slate-200">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Monthly Budget Snapshot
                    </p>
                    <p className="text-lg font-bold text-slate-900">November 2026</p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    On Track
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-xs text-slate-500">Monthly Limit</p>
                    <p className="mt-1 text-lg font-bold text-slate-900">₹25,000</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-xs text-slate-500">Remaining</p>
                    <p className="mt-1 text-lg font-bold text-emerald-600">₹8,450</p>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs font-medium mb-1.5">
                    <span className="text-slate-600">Budget Utilization</span>
                    <span className="text-slate-900">66.2%</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full w-[66%] rounded-full bg-blue-600" />
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Food &amp; Groceries</span>
                    <span className="font-semibold text-slate-900">₹5,100</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Bills &amp; Utilities</span>
                    <span className="font-semibold text-slate-900">₹3,450</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Education &amp; Travel</span>
                    <span className="font-semibold text-slate-900">₹4,450</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Features */}
      <section id="features" className="py-20 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Core Capabilities
            </p>
            <h2 className="mt-2 text-3xl font-bold text-slate-900 tracking-tight">
              Everything you need for daily financial clarity
            </h2>
            <p className="mt-3 text-slate-600">
              Built without clutter so you spend 30 seconds a day tracking and
              make smarter choices all month.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs"
              >
                <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">
                  {title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-white border-y border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              How It Works
            </p>
            <h2 className="mt-2 text-3xl font-bold text-slate-900 tracking-tight">
              Three simple steps to stay within budget
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8">
            {steps.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl bg-slate-50 border border-slate-200 p-6"
              >
                <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">
                  STEP {item.step}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits + CTA */}
      <section id="benefits" className="py-20 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-slate-900 text-white p-8 sm:p-12 lg:p-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
                <TrendingDown className="h-4 w-4" />
                Why ExpenseManager
              </div>
              <h2 className="mt-3 text-3xl font-bold tracking-tight">
                Avoid month-end surprises and build real financial discipline
              </h2>
              <ul className="mt-6 space-y-3">
                {benefits.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-3 text-sm text-slate-300">
                    <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-5 lg:text-right">
              <div className="rounded-2xl bg-slate-800 border border-slate-700 p-6 text-left">
                <h3 className="text-lg font-semibold text-white">
                  Ready to take control?
                </h3>
                <p className="mt-2 text-sm text-slate-300">
                  Create your free account in under a minute or explore the live
                  interactive prototype right away.
                </p>
                <div className="mt-6 flex flex-col sm:flex-row lg:flex-col gap-3">
                  <Link
                    to="/register"
                    className="rounded-xl bg-blue-600 px-5 py-3 text-center text-sm font-semibold text-white hover:bg-blue-500 transition-colors"
                  >
                    Create Free Account
                  </Link>
                  <Link
                    to="/login"
                    className="rounded-xl border border-slate-600 px-5 py-3 text-center text-sm font-semibold text-slate-200 hover:bg-slate-700 transition-colors"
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
