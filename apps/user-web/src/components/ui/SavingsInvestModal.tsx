import type {
  CurrencyCode,
  SavingsProviderStatusDTO,
  SavingsTransactionIntentInput,
  SavingsTransactionType,
} from '@expensemanager/shared';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { brandEase } from '../ds/MotionPrimitives';
import { formatCurrency } from '../../utils/currency';

interface SavingsInvestModalProps {
  isOpen: boolean;
  onClose: () => void;
  providerStatus: SavingsProviderStatusDTO | null;
  currency: CurrencyCode;
  defaultAmount?: number;
  maxSuggestedAmount: number;
  isDemoMode: boolean;
  onExecuteTransaction: (input: SavingsTransactionIntentInput) => Promise<void>;
  onStartZerodhaOAuth?: () => Promise<void>;
}

export function SavingsInvestModal({
  isOpen,
  onClose,
  providerStatus,
  currency,
  defaultAmount = 1000,
  maxSuggestedAmount,
  isDemoMode,
  onExecuteTransaction,
  onStartZerodhaOAuth,
}: SavingsInvestModalProps) {
  const [txType, setTxType] = useState<SavingsTransactionType>('BUY');
  const [amountInput, setAmountInput] = useState(
    String(defaultAmount > 0 ? defaultAmount : 1000)
  );
  const [explicitConsent, setExplicitConsent] = useState(false);
  const [riskAcknowledged, setRiskAcknowledged] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setTxType('BUY');
    setAmountInput(String(defaultAmount > 0 ? defaultAmount : 1000));
    setExplicitConsent(false);
    setRiskAcknowledged(false);
    setError(null);
    setSubmitting(false);
    setIdempotencyKey(`idem-${crypto.randomUUID()}`);
  }, [isOpen, defaultAmount, providerStatus?.provider]);

  const numericAmount = Number(amountInput) || 0;
  const quotePrice = providerStatus?.liveQuote.pricePerUnit ?? 0;
  const estimatedQty = useMemo(() => {
    if (numericAmount <= 0 || quotePrice <= 0) return 0;
    return Number((numericAmount / quotePrice).toFixed(4));
  }, [numericAmount, quotePrice]);

  if (!providerStatus) return null;

  const isOnboardingBlocked =
    !isDemoMode && providerStatus.requiresCommercialOnboarding;
  const isBrokerDisconnected =
    !isDemoMode &&
    providerStatus.provider === 'ZERODHA' &&
    !providerStatus.requiresCommercialOnboarding &&
    !providerStatus.userConnection.isConnected;

  const canExecuteOrder =
    !isOnboardingBlocked &&
    !isBrokerDisconnected &&
    numericAmount > 0 &&
    explicitConsent &&
    riskAcknowledged &&
    !submitting;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canExecuteOrder) return;
    setError(null);
    setSubmitting(true);
    try {
      await onExecuteTransaction({
        provider: providerStatus.provider,
        category: providerStatus.category,
        type: txType,
        amount: Math.round(numericAmount * 100) / 100,
        assetQuantity: estimatedQty,
        idempotencyKey,
        explicitConsent: true,
        riskAcknowledged: true,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to initiate order'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1412]/65 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Review ${providerStatus.displayName} order`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.25, ease: brandEase }}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-[#F5F0E6] border border-[#DDD3C1] shadow-2xl"
          >
            {/* Header */}
            <div className="relative overflow-hidden bg-[#344E41] text-[#F5F0E6] px-6 py-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#7ED957]">
                  {isDemoMode
                    ? 'Demo Paper Simulation • No Real Money'
                    : 'Verified Partner Order Review'}
                </p>
                <h2 className="mt-1 text-lg font-extrabold font-display">
                  {providerStatus.displayName}
                </h2>
                <p className="text-xs text-[#D8E0D8] mt-0.5">
                  {providerStatus.regulatoryType === 'SEBI_REGULATED_BROKER'
                    ? 'SEBI-Regulated Equity Broker Flow'
                    : 'Digital Bullion Savings Product'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-1.5 text-[#D8E0D8] hover:bg-white/10 hover:text-white"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirm} className="p-6 space-y-5">
              {/* Live Mode Provider Onboarding Gate */}
              {isOnboardingBlocked && (
                <div className="rounded-2xl bg-white border border-[#E94F37]/40 p-4 space-y-3">
                  <div className="flex items-start gap-2.5 text-[#E94F37]">
                    <KeyRound className="h-5 w-5 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-[#0F1412]">
                        Commercial Partner Onboarding Required
                      </p>
                      <p className="text-xs text-[#5A6A62] mt-1">
                        Live execution cannot proceed until merchant API access and
                        server environment variables are provisioned. We never
                        simulate live partner purchases.
                      </p>
                    </div>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#344E41] pl-1">
                    {providerStatus.onboardingChecklist.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#14452F] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  {providerStatus.externalActionUrl && (
                    <a
                      href={providerStatus.externalActionUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#344E41] px-4 py-2 text-xs font-bold text-[#F5F0E6] hover:bg-[#263B31] transition-colors"
                    >
                      {providerStatus.externalActionLabel || 'Open Official Provider'}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              )}

              {/* Live Mode Zerodha OAuth Gate */}
              {isBrokerDisconnected && (
                <div className="rounded-2xl bg-white border border-[#344E41]/30 p-4 space-y-3">
                  <p className="text-sm font-bold text-[#0F1412]">
                    Connect Zerodha Kite Account via Official OAuth
                  </p>
                  <p className="text-xs text-[#5A6A62]">
                    Authenticate directly on Kite Connect. ExpenseManager never asks
                    for or stores your broker password, OTP, or TOTP secret.
                  </p>
                  {onStartZerodhaOAuth && (
                    <button
                      type="button"
                      onClick={() => void onStartZerodhaOAuth()}
                      className="inline-flex items-center gap-2 rounded-full bg-[#0F1412] px-4 py-2 text-xs font-bold text-white hover:bg-[#14452F]"
                    >
                      Connect Zerodha via Kite OAuth
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#7ED957]" />
                    </button>
                  )}
                </div>
              )}

              {/* Buy / Sell Action Selector */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#5A6A62] mb-2">
                  Transaction Direction
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTxType('BUY')}
                    className={`rounded-full py-2 text-xs font-bold border transition-colors ${
                      txType === 'BUY'
                        ? 'bg-[#344E41] text-[#F5F0E6] border-[#344E41]'
                        : 'bg-white text-[#0F1412] border-[#DCE5DF]'
                    }`}
                  >
                    Buy / Invest
                  </button>
                  <button
                    type="button"
                    disabled={!isDemoMode && !providerStatus.supportsSell}
                    onClick={() => setTxType('SELL')}
                    className={`rounded-full py-2 text-xs font-bold border transition-colors ${
                      txType === 'SELL'
                        ? 'bg-[#E94F37] text-white border-[#E94F37]'
                        : 'bg-white text-[#0F1412] border-[#DCE5DF] disabled:opacity-50'
                    }`}
                  >
                    Sell / Redeem
                  </button>
                </div>
              </div>

              {/* Amount & Estimated Quantity */}
              <div className="rounded-2xl bg-white border border-[#DCE5DF] p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="savings-order-amount"
                    className="font-bold uppercase tracking-wider text-[#5A6A62]"
                  >
                    Amount ({currency})
                  </label>
                  {maxSuggestedAmount > 0 && (
                    <button
                      type="button"
                      onClick={() => setAmountInput(String(maxSuggestedAmount))}
                      className="font-bold text-[#14452F] hover:underline"
                    >
                      Use unspent: {formatCurrency(maxSuggestedAmount, currency)}
                    </button>
                  )}
                </div>
                <input
                  id="savings-order-amount"
                  type="number"
                  step="0.01"
                  min="1"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full rounded-2xl border border-[#DCE5DF] bg-[#F4F7F5] px-4 py-3 text-xl font-extrabold font-display tabular-nums text-[#0F1412] focus:border-[#344E41] focus:bg-white focus:outline-none"
                />

                <div className="flex items-center justify-between text-xs pt-2 border-t border-[#EDF3EF]">
                  <span className="text-[#5A6A62]">Indicative / Live Quote</span>
                  <span className="font-bold text-[#0F1412] tabular-nums">
                    {quotePrice > 0
                      ? `${formatCurrency(quotePrice, currency)} (${providerStatus.liveQuote.unitLabel})`
                      : 'Unavailable (Onboarding Required)'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#5A6A62]">Estimated Quantity</span>
                  <span className="font-bold text-[#14452F] tabular-nums">
                    {quotePrice > 0
                      ? `${estimatedQty} ${providerStatus.category === 'STOCKS' ? 'units' : 'grams'}`
                      : 'Calculated at partner execution'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#6E7C74]">
                  <span>Idempotency Protection Key</span>
                  <span className="font-mono">{idempotencyKey.slice(0, 18)}…</span>
                </div>
              </div>

              {/* Risk Disclosure */}
              <div className="rounded-2xl bg-[#FDF3F1] border border-[#E94F37]/30 p-3.5 text-xs text-[#4A5D52] flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-[#E94F37] shrink-0 mt-0.5" />
                <p>{providerStatus.legalDisclaimer}</p>
              </div>

              {/* Explicit Authorization & Consent Checkboxes */}
              <div className="space-y-2.5">
                <label className="flex items-start gap-2.5 text-xs text-[#0F1412] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={explicitConsent}
                    onChange={(e) => setExplicitConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#344E41] rounded"
                  />
                  <span>
                    <strong>Explicit Authorization:</strong> I confirm this{' '}
                    {txType} order of{' '}
                    <span className="font-bold tabular-nums">
                      {formatCurrency(numericAmount, currency)}
                    </span>{' '}
                    manually. ExpenseManager never moves funds automatically.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 text-xs text-[#0F1412] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={riskAcknowledged}
                    onChange={(e) => setRiskAcknowledged(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#344E41] rounded"
                  />
                  <span>
                    <strong>Regulatory &amp; Market Disclosure:</strong> I acknowledge
                    that returns are not guaranteed and bullion vs. SEBI-regulated
                    securities carry distinct regulatory protections.
                  </span>
                </label>
              </div>

              {error && (
                <div className="rounded-xl bg-[#FCE9E5] border border-[#E94F37]/40 px-3.5 py-2 text-xs font-semibold text-[#C93B25]">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full border border-[#DCE5DF] bg-white px-5 py-2.5 text-xs font-semibold text-[#0F1412] hover:bg-[#EDF3EF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!canExecuteOrder}
                  className="inline-flex items-center gap-2 rounded-full bg-[#344E41] px-5 py-2.5 text-xs font-bold text-[#F5F0E6] hover:bg-[#263B31] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                >
                  {isDemoMode ? (
                    <ShieldCheck className="h-4 w-4 text-[#7ED957]" />
                  ) : (
                    <Lock className="h-4 w-4 text-[#7ED957]" />
                  )}
                  {submitting
                    ? 'Verifying with Provider...'
                    : isDemoMode
                      ? 'Submit Demo Paper Order'
                      : 'Authorize & Send to Provider'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
