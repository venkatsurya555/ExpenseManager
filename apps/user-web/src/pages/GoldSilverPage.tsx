import type {
  DigiGoldIntegrationStatusDTO,
  SavingsTransactionDTO,
} from '@expensemanager/shared';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  Coins,
  ExternalLink,
  Gem,
  Info,
  Lock,
  Repeat,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { EditorialCard, PageTransition } from '../components/ds/MotionPrimitives';
import {
  GoldBullionIllustration,
  SilverIngotIllustration,
} from '../components/ds/SavingsIllustrations';
import { MetalRatesMonitorSection } from '../components/savings/MetalRatesMonitorSection';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { integrationsApi, savingsApi } from '../services/userApi';
import { formatCurrency } from '../utils/currency';

const FALLBACK_DIGIGOLD_STATUS: DigiGoldIntegrationStatusDTO = {
  provider: 'DIGIGOLD',
  configured: false,
  status: 'ONBOARDING_REQUIRED',
  buyGoldUrl: 'https://www.digigold.com/buygold',
  buySilverUrl: 'https://www.digigold.com/buysilver',
  sipUrl: 'https://www.digigold.com/sip',
  mainUrl: 'https://www.digigold.com',
  jewellersProgramUrl: 'https://www.digigold.com/jewellers-program',
  goldQuote: null,
  silverQuote: null,
  taxPercent: null,
  lastUpdatedAt: null,
  onboardingChecklist: [
    'Apply via DigiGold Partner Program (https://www.digigold.com/jewellers-program) and complete KYB verification',
    'Obtain official DigiGold Partner API documentation and credentials',
    'Configure DIGIGOLD_API_KEY, DIGIGOLD_API_SECRET, DIGIGOLD_BASE_URL, and DIGIGOLD_WEBHOOK_SECRET on server',
  ],
  requiredEnvVars: [
    'DIGIGOLD_API_KEY',
    'DIGIGOLD_API_SECRET',
    'DIGIGOLD_BASE_URL',
    'DIGIGOLD_WEBHOOK_SECRET',
  ],
  disclaimer:
    'DigiGold Partner API execution requires merchant onboarding. Until credentials are configured, Buy Gold, Buy Silver, and SIP safely open DigiGold in a new tab. No simulated purchases are executed.',
};

const QUICK_GOLD_AMOUNTS = [500, 1000, 2500, 5000];
const QUICK_SILVER_AMOUNTS = [250, 500, 1000, 2500];

export function GoldSilverPage() {
  const { user, isDemoMode } = useAuth();
  const { remainingBalance, currentBudget, currentMonthSpent } = useFinance();
  const currency = currentBudget?.currency ?? user?.preferredCurrency ?? 'INR';

  const [goldAmountInr, setGoldAmountInr] = useState('1000');
  const [silverAmountInr, setSilverAmountInr] = useState('500');

  const statusQuery = useQuery<DigiGoldIntegrationStatusDTO>({
    queryKey: ['digigold-integration-status', isDemoMode],
    queryFn: async () => {
      if (isDemoMode) return FALLBACK_DIGIGOLD_STATUS;
      try {
        return await integrationsApi.getDigiGoldStatus();
      } catch {
        return FALLBACK_DIGIGOLD_STATUS;
      }
    },
    staleTime: 60_000,
  });

  const txsQuery = useQuery<SavingsTransactionDTO[]>({
    queryKey: ['digigold-gold-silver-txs', isDemoMode, user?.id],
    queryFn: async () => {
      if (isDemoMode) return [];
      try {
        const list = await savingsApi.listTransactions();
        return list.filter(
          (tx) =>
            tx.provider === 'DIGIGOLD' ||
            tx.category === 'GOLD' ||
            tx.category === 'SILVER' ||
            tx.category === 'JAR_GOLD'
        );
      } catch {
        return [];
      }
    },
    staleTime: 60_000,
  });

  const digi = statusQuery.data ?? FALLBACK_DIGIGOLD_STATUS;
  const goldNumeric = Math.max(0, Number(goldAmountInr) || 0);
  const silverNumeric = Math.max(0, Number(silverAmountInr) || 0);

  const estimatedGoldGrams = useMemo(() => {
    if (!digi.goldQuote?.price || goldNumeric <= 0) return null;
    const gst = digi.taxPercent ?? 3;
    const netInr = goldNumeric / (1 + gst / 100);
    return Number((netInr / digi.goldQuote.price).toFixed(4));
  }, [digi.goldQuote, digi.taxPercent, goldNumeric]);

  const estimatedSilverGrams = useMemo(() => {
    if (!digi.silverQuote?.price || silverNumeric <= 0) return null;
    const gst = digi.taxPercent ?? 3;
    const netInr = silverNumeric / (1 + gst / 100);
    return Number((netInr / digi.silverQuote.price).toFixed(4));
  }, [digi.silverQuote, digi.taxPercent, silverNumeric]);

  const bullionTxs = txsQuery.data ?? [];

  return (
    <PageTransition className="space-y-6">
      {/* Header & DigiGold Official Status */}
      <EditorialCard variant="forest" className="relative overflow-hidden p-6 sm:p-8">
        <div className="emerald-stripes-overlay absolute inset-0 pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F0E6]/15 border border-[#F5F0E6]/25 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#7ED957]">
              <Gem className="h-3.5 w-3.5" />
              DigiGold Precious Metals Desk
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight text-[#F5F0E6]">
              Digital Gold &amp; Silver Savings
            </h1>
            <p className="text-sm text-[#DCECE3]">
              Explore 24K (999 purity) Gold and 999 Fine Silver using your voluntary unspent monthly balance. Never auto-invested without your explicit action.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
              <span className="rounded-full bg-black/25 border border-white/15 px-3 py-1.5 text-[#F5F0E6] font-semibold">
                Remaining Budget:{' '}
                <strong className="text-[#7ED957]">
                  {formatCurrency(Math.max(0, remainingBalance), currency)}
                </strong>
              </span>
              <span className="rounded-full bg-black/25 border border-white/15 px-3 py-1.5 text-[#F5F0E6] font-semibold">
                Monthly Spent:{' '}
                <strong>{formatCurrency(currentMonthSpent, currency)}</strong>
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F5F0E6] text-[#1D2D25] p-4 sm:p-5 max-w-sm w-full space-y-2 shadow-md">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#344E41]">
                DigiGold Partner API
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  digi.configured
                    ? 'bg-[#E5F7DC] text-[#14452F]'
                    : 'bg-[#FCE9E5] text-[#C93B25]'
                }`}
              >
                {digi.configured ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : (
                  <Lock className="h-3 w-3" />
                )}
                {digi.status === 'ACTIVE' ? 'CONNECTED' : 'ONBOARDING REQUIRED'}
              </span>
            </div>
            <p className="text-xs text-[#344E41]/85 leading-relaxed">
              {digi.disclaimer}
            </p>
            <a
              href={digi.jewellersProgramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#344E41] underline hover:text-[#E94F37]"
            >
              Official DigiGold Partner Program
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </EditorialCard>

      {/* Gold & Silver Dedicated Action Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* GOLD SECTION */}
        <EditorialCard className="p-6 border border-[#DDD3C1] bg-[#F5F0E6]/45 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="shrink-0">
                <GoldBullionIllustration />
              </div>
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#344E41]">
                  24K • 999 Purity
                </span>
                <h2 className="text-xl font-extrabold text-[#1D2D24]">
                  Digital Gold
                </h2>
              </div>
            </div>

            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#5A6B61]">
                Verified Rate
              </p>
              <p className="text-sm font-extrabold text-[#344E41]">
                {digi.goldQuote?.price
                  ? `${formatCurrency(digi.goldQuote.price, 'INR')} / g`
                  : 'Awaiting API Feed'}
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <label
              htmlFor="digigold-gold-inr"
              className="block text-xs font-bold text-[#344E41]"
            >
              Amount to Allocate (₹)
            </label>
            <div className="flex flex-wrap gap-2">
              {QUICK_GOLD_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setGoldAmountInr(String(amt))}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    goldNumeric === amt
                      ? 'bg-[#344E41] text-[#F5F0E6]'
                      : 'bg-white border border-[#344E41]/20 text-[#344E41] hover:bg-[#344E41]/10'
                  }`}
                >
                  ₹{amt.toLocaleString('en-IN')}
                </button>
              ))}
            </div>
            <input
              id="digigold-gold-inr"
              type="number"
              min="1"
              step="1"
              value={goldAmountInr}
              onChange={(e) => setGoldAmountInr(e.target.value)}
              className="w-full rounded-2xl border border-[#344E41]/25 bg-white px-4 py-2.5 text-sm font-bold text-[#1D2D24] focus:outline-none focus:ring-2 focus:ring-[#344E41]"
            />
          </div>

          <div className="rounded-2xl bg-white border border-[#344E41]/15 p-4 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[#5A6B61]">Purchase Summary</span>
              <span className="font-bold text-[#1D2D24]">
                {formatCurrency(goldNumeric, 'INR')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A6B61]">Estimated Gold Quantity</span>
              <span className="font-bold text-[#344E41]">
                {estimatedGoldGrams !== null
                  ? `~${estimatedGoldGrams} g (after GST)`
                  : 'Shown live after partner feed connection'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A6B61]">Tax Disclosure</span>
              <span className="font-semibold text-[#1D2D24]">
                3% GST applies on gold bullion in India
              </span>
            </div>
          </div>

          <a
            href={digi.buyGoldUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#344E41] text-[#F5F0E6] px-5 py-3.5 text-sm font-bold hover:bg-[#273B31] transition shadow-sm"
          >
            <Coins className="h-4 w-4 text-[#7ED957]" />
            Buy Gold on Official DigiGold
            <ExternalLink className="h-4 w-4" />
          </a>
        </EditorialCard>

        {/* SILVER SECTION */}
        <EditorialCard className="p-6 border border-[#DDD3C1] bg-[#F5F0E6]/45 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="shrink-0">
                <SilverIngotIllustration />
              </div>
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#344E41]">
                  999 Fine Purity
                </span>
                <h2 className="text-xl font-extrabold text-[#1D2D24]">
                  Digital Silver
                </h2>
              </div>
            </div>

            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#5A6B61]">
                Verified Rate
              </p>
              <p className="text-sm font-extrabold text-[#344E41]">
                {digi.silverQuote?.price
                  ? `${formatCurrency(digi.silverQuote.price, 'INR')} / g`
                  : 'Awaiting API Feed'}
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <label
              htmlFor="digigold-silver-inr"
              className="block text-xs font-bold text-[#344E41]"
            >
              Amount to Allocate (₹)
            </label>
            <div className="flex flex-wrap gap-2">
              {QUICK_SILVER_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setSilverAmountInr(String(amt))}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    silverNumeric === amt
                      ? 'bg-[#344E41] text-[#F5F0E6]'
                      : 'bg-white border border-[#344E41]/20 text-[#344E41] hover:bg-[#344E41]/10'
                  }`}
                >
                  ₹{amt.toLocaleString('en-IN')}
                </button>
              ))}
            </div>
            <input
              id="digigold-silver-inr"
              type="number"
              min="1"
              step="1"
              value={silverAmountInr}
              onChange={(e) => setSilverAmountInr(e.target.value)}
              className="w-full rounded-2xl border border-[#344E41]/25 bg-white px-4 py-2.5 text-sm font-bold text-[#1D2D24] focus:outline-none focus:ring-2 focus:ring-[#344E41]"
            />
          </div>

          <div className="rounded-2xl bg-white border border-[#344E41]/15 p-4 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[#5A6B61]">Purchase Summary</span>
              <span className="font-bold text-[#1D2D24]">
                {formatCurrency(silverNumeric, 'INR')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A6B61]">Estimated Silver Quantity</span>
              <span className="font-bold text-[#344E41]">
                {estimatedSilverGrams !== null
                  ? `~${estimatedSilverGrams} g (after GST)`
                  : 'Shown live after partner feed connection'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A6B61]">Tax Disclosure</span>
              <span className="font-semibold text-[#1D2D24]">
                3% GST applies on silver bullion in India
              </span>
            </div>
          </div>

          <a
            href={digi.buySilverUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#344E41] text-[#F5F0E6] px-5 py-3.5 text-sm font-bold hover:bg-[#273B31] transition shadow-sm"
          >
            <Coins className="h-4 w-4 text-[#7ED957]" />
            Buy Silver on Official DigiGold
            <ExternalLink className="h-4 w-4" />
          </a>
        </EditorialCard>
      </div>

      {/* Featured Gold & Silver SIP Card */}
      <EditorialCard className="p-6 sm:p-7 bg-[#F5F0E6] border border-[#344E41]/20 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#344E41] text-[#F5F0E6] px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
            <Repeat className="h-3.5 w-3.5 text-[#7ED957]" />
            Systematic Investment Plan (SIP)
          </div>
          <h2 className="text-xl font-extrabold text-[#1D2D24]">
            Gold &amp; Silver SIP with DigiGold
          </h2>
          <p className="text-sm text-[#344E41]/85">
            Build your gold and silver savings through regular investments. Start or manage your systematic gold and silver plan directly on DigiGold&apos;s official SIP portal.
          </p>
        </div>

        <a
          href={digi.sipUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#E94F37] text-white px-6 py-3.5 text-sm font-bold hover:bg-[#D13F29] transition shadow-sm shrink-0"
        >
          <Sparkles className="h-4 w-4" />
          Explore Gold &amp; Silver SIP
          <ExternalLink className="h-4 w-4" />
        </a>
      </EditorialCard>

      {/* Authentic Live Market Rate Feed Section (Never Fabricated) */}
      <MetalRatesMonitorSection
        isDemoMode={isDemoMode}
        defaultCalcAmount={goldNumeric || 1000}
      />

      {/* Verified Gold & Silver Transaction History */}
      <EditorialCard className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#1D2D24]">
              Verified Gold &amp; Silver Transaction History
            </h2>
            <p className="text-xs text-[#627369]">
              Only webhook-verified partner transactions appear here. Pending and failed orders are tracked transparently.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F0E6] px-3 py-1 text-[11px] font-bold text-[#344E41]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Zero Fake Entries
          </span>
        </div>

        {bullionTxs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#344E41]/25 bg-[#F5F0E6]/40 p-6 text-center space-y-1.5">
            <AlertCircle className="h-5 w-5 text-[#344E41] mx-auto" />
            <p className="text-sm font-bold text-[#1D2D24]">
              No verified Gold or Silver transactions yet
            </p>
            <p className="text-xs text-[#344E41]/75 max-w-md mx-auto">
              Once your DigiGold partner integration is connected or verified bullion transactions occur, they will appear here with real timestamps and statuses.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#DCE5DF] text-[#5A6B61] uppercase text-[11px]">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Provider / Asset</th>
                  <th className="py-2.5 pr-4">Amount</th>
                  <th className="py-2.5 pr-4">Quantity</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2EE]">
                {bullionTxs.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-3 pr-4 text-[#627369]">
                      {new Date(tx.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-[#1D2D24]">
                      {tx.provider} • {tx.type}
                    </td>
                    <td className="py-3 pr-4 font-bold tabular-nums text-[#1D2D24]">
                      {formatCurrency(tx.amount, tx.currency)}
                    </td>
                    <td className="py-3 pr-4 tabular-nums text-[#344E41]">
                      {tx.assetQuantity > 0
                        ? `${tx.assetQuantity} ${tx.unitLabel}`
                        : 'Pending'}
                    </td>
                    <td className="py-3">
                      <span className="rounded-full bg-[#F5F0E6] px-2.5 py-0.5 font-bold text-[#344E41]">
                        {tx.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="rounded-2xl bg-[#F5F0E6]/60 p-3.5 text-[11px] text-[#344E41]/85 flex items-start gap-2">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#344E41]" />
          <span>
            Technical Partner Note: Never attempt unauthorized HTML scraping or fake purchase simulation. Direct in-app execution enables automatically once valid DigiGold merchant API credentials are configured on the backend server.
          </span>
        </div>
      </EditorialCard>
    </PageTransition>
  );
}
