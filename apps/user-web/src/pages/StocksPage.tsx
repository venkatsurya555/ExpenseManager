import type {
  GrowwStockQuoteDTO,
  GrowwTopStocksPayloadDTO,
} from '@expensemanager/shared';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDownRight,
  ArrowUpRight,
  CandlestickChart,
  Clock,
  ExternalLink,
  Info,
  RefreshCw,
  Search,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { EditorialCard, PageTransition } from '../components/ds/MotionPrimitives';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { stocksApi } from '../services/userApi';
import { formatCurrency } from '../utils/currency';

function formatInr(val: number): string {
  return `₹${val.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatIst(iso?: string): string {
  if (!iso) return 'Syncing...';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Syncing...';
  return (
    d.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }) + ' IST'
  );
}

export function StocksPage() {
  const { user } = useAuth();
  const { currentBudget, remainingBalance } = useFinance();
  const currency = currentBudget?.currency ?? user?.preferredCurrency ?? 'INR';

  const [displayLimit, setDisplayLimit] = useState<10 | 25>(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [investBudgetInr, setInvestBudgetInr] = useState('');

  const topStocksQuery = useQuery<GrowwTopStocksPayloadDTO>({
    queryKey: ['groww-top-stocks', displayLimit],
    queryFn: () => stocksApi.getTopGroww(displayLimit),
    staleTime: 120_000,
    refetchInterval: 300_000,
  });

  const handleRefresh = async () => {
    await stocksApi.getTopGroww(displayLimit, true);
    await topStocksQuery.refetch();
  };

  const rawStocks = topStocksQuery.data?.stocks ?? [];
  const filteredStocks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rawStocks;
    return rawStocks.filter(
      (s) =>
        s.companyName.toLowerCase().includes(q) ||
        s.companyShortName.toLowerCase().includes(q) ||
        s.nseScriptCode.toLowerCase().includes(q) ||
        s.bseScriptCode.toLowerCase().includes(q)
    );
  }, [rawStocks, searchQuery]);

  const numericAlloc = Math.max(0, Number(investBudgetInr) || 0);

  return (
    <PageTransition className="space-y-6">
      {/* Header Banner */}
      <EditorialCard variant="forest" className="relative overflow-hidden p-6 sm:p-8">
        <div className="emerald-stripes-overlay absolute inset-0 pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F0E6]/15 border border-[#F5F0E6]/25 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#7ED957]">
              <CandlestickChart className="h-3.5 w-3.5" />
              Groww Top Volume Equities
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight text-[#F5F0E6]">
              Top Stocks to Invest via Groww
            </h1>
            <p className="text-sm text-[#DCECE3]">
              Live NSE/BSE top-volume companies sourced from Groww Markets. Inspect share price, daily movement, 52-week range, and open any company directly on Groww to buy voluntarily using your unspent funds.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
              <span className="rounded-full bg-black/25 border border-white/15 px-3 py-1.5 text-[#F5F0E6] font-semibold">
                Remaining Monthly Budget:{' '}
                <strong className="text-[#7ED957]">
                  {formatCurrency(Math.max(0, remainingBalance), currency)}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/25 border border-white/15 px-3 py-1.5 text-[#DCECE3]">
                <Clock className="h-3.5 w-3.5 text-[#7ED957]" />
                {formatIst(topStocksQuery.data?.fetchedAt)}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
            <a
              href="https://groww.in/markets/top-volume"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#F5F0E6] text-[#344E41] px-5 py-3 text-xs font-extrabold hover:bg-white transition shadow-sm"
            >
              <TrendingUp className="h-4 w-4" />
              Open Groww Top Volume Market
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={topStocksQuery.isFetching}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#F5F0E6]/30 bg-white/10 text-[#F5F0E6] px-5 py-2.5 text-xs font-bold hover:bg-white/20 disabled:opacity-55 transition"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  topStocksQuery.isFetching ? 'animate-spin' : ''
                }`}
              />
              {topStocksQuery.isFetching ? 'Refreshing Live Feed...' : 'Refresh Stock Prices'}
            </button>
          </div>
        </div>
      </EditorialCard>

      {/* Filter, Search & Optional Share Estimator Strip */}
      <EditorialCard className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {([10, 25] as const).map((cnt) => (
            <button
              key={cnt}
              type="button"
              onClick={() => setDisplayLimit(cnt)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold border transition ${
                displayLimit === cnt
                  ? 'bg-[#344E41] text-[#F5F0E6] border-[#344E41]'
                  : 'bg-white text-[#344E41] border-[#DCE5DF] hover:bg-[#F5F0E6]/50'
              }`}
            >
              Top {cnt} Stocks
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 flex-1 lg:justify-end">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="h-3.5 w-3.5 text-[#627369] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter company or NSE symbol..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-full border border-[#DCE5DF] bg-[#F4F7F5] pl-9 pr-4 py-2 text-xs text-[#0F1412] focus:border-[#344E41] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="stock-budget-estimator"
              className="text-xs font-semibold text-[#344E41] whitespace-nowrap"
            >
              Estimate Shares (₹):
            </label>
            <input
              id="stock-budget-estimator"
              type="number"
              min="0"
              step="1"
              placeholder="Enter amount"
              value={investBudgetInr}
              onChange={(e) => setInvestBudgetInr(e.target.value)}
              className="w-32 rounded-full border border-[#DCE5DF] bg-[#F4F7F5] px-3.5 py-2 text-xs font-bold text-[#0F1412] focus:border-[#344E41] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </EditorialCard>

      {/* Stocks List Card */}
      <EditorialCard className="p-0 overflow-hidden">
        {topStocksQuery.isLoading ? (
          <div className="p-10 text-center text-sm text-[#627369]">
            Fetching live Top Volume stocks from Groww...
          </div>
        ) : topStocksQuery.isError ? (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm font-bold text-[#E94F37]">
              Unable to reach Groww Top Volume market feed right now.
            </p>
            <a
              href="https://groww.in/markets/top-volume"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#344E41] underline"
            >
              Open Groww Top Volume directly <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F5F0E6]/75 border-b border-[#344E41]/15 text-[11px] font-bold uppercase tracking-wider text-[#344E41]">
                  <th className="py-3.5 pl-5 pr-3">#</th>
                  <th className="py-3.5 pr-4">Company &amp; Symbol</th>
                  <th className="py-3.5 pr-4 text-right">Share Price (LTP)</th>
                  <th className="py-3.5 pr-4 text-right">1D Change</th>
                  <th className="py-3.5 pr-4 hidden md:table-cell text-right">
                    52W Range
                  </th>
                  <th className="py-3.5 pr-4 hidden lg:table-cell text-right">
                    Market Cap
                  </th>
                  {numericAlloc > 0 && (
                    <th className="py-3.5 pr-4 text-right">Est. Qty</th>
                  )}
                  <th className="py-3.5 pl-2 pr-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2EE]">
                {filteredStocks.map((stock: GrowwStockQuoteDTO) => {
                  const isUp = stock.dayChange >= 0;
                  const estQty =
                    numericAlloc > 0 && stock.ltp > 0
                      ? Math.floor(numericAlloc / stock.ltp)
                      : 0;
                  return (
                    <tr
                      key={stock.isin || stock.searchId}
                      className="hover:bg-[#F5F0E6]/35 transition-colors"
                    >
                      <td className="py-3.5 pl-5 pr-3 font-extrabold text-[#344E41] tabular-nums">
                        {stock.rank}
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-3 min-w-[180px]">
                          {stock.logoUrl ? (
                            <img
                              src={stock.logoUrl}
                              alt={stock.companyShortName}
                              className="h-8 w-8 rounded-full border border-[#DCE5DF] bg-white object-contain p-0.5 shrink-0"
                            />
                          ) : (
                            <div className="h-8 w-8 rounded-full bg-[#344E41] text-[#F5F0E6] text-[11px] font-bold flex items-center justify-center shrink-0">
                              {stock.companyShortName.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-[#0F1412] truncate">
                              {stock.companyName}
                            </p>
                            <div className="flex items-center gap-1.5 text-[11px] text-[#627369]">
                              <span className="font-mono font-semibold text-[#344E41]">
                                {stock.nseScriptCode || stock.bseScriptCode}
                              </span>
                              {stock.tag && (
                                <span className="rounded-full bg-[#F5F0E6] px-2 py-0.2 text-[10px] font-semibold text-[#344E41]">
                                  {stock.tag}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-right font-extrabold tabular-nums text-[#0F1412] whitespace-nowrap">
                        {formatInr(stock.ltp)}
                      </td>
                      <td className="py-3.5 pr-4 text-right whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                            isUp
                              ? 'bg-[#E5F7DC] text-[#14452F]'
                              : 'bg-[#FCE9E5] text-[#C93B25]'
                          }`}
                        >
                          {isUp ? (
                            <ArrowUpRight className="h-3 w-3" />
                          ) : (
                            <ArrowDownRight className="h-3 w-3" />
                          )}
                          {isUp ? '+' : ''}
                          {stock.dayChangePercent.toFixed(2)}%
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 hidden md:table-cell text-right text-xs text-[#5A6A62] tabular-nums whitespace-nowrap">
                        ₹{stock.yearLow.toLocaleString('en-IN')} – ₹
                        {stock.yearHigh.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 pr-4 hidden lg:table-cell text-right text-xs font-semibold text-[#344E41] tabular-nums whitespace-nowrap">
                        ₹{Math.round(stock.marketCapCr).toLocaleString('en-IN')} Cr
                      </td>
                      {numericAlloc > 0 && (
                        <td className="py-3.5 pr-4 text-right font-bold text-[#344E41] tabular-nums whitespace-nowrap">
                          {estQty} shares
                        </td>
                      )}
                      <td className="py-3.5 pl-2 pr-5 text-right whitespace-nowrap">
                        <a
                          href={stock.growwBuyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#344E41] px-4 py-1.5 text-xs font-bold text-[#F5F0E6] hover:bg-[#14452F] transition shadow-2xs"
                        >
                          Buy on Groww
                          <ExternalLink className="h-3 w-3 text-[#7ED957]" />
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </EditorialCard>

      <div className="rounded-2xl bg-[#F5F0E6] border border-[#344E41]/15 p-4 text-xs text-[#344E41]/90 flex items-start gap-2.5">
        <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#344E41]" />
        <span>
          <strong>Market Notice:</strong> Stock prices and Top Volume rankings are sourced live from{' '}
          <a
            href="https://groww.in/markets/top-volume"
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-bold"
          >
            groww.in/markets/top-volume
          </a>{' '}
          for discovery and voluntary planning. Selecting <strong>Buy on Groww</strong> opens the stock directly on Groww so you authorize any investment yourself inside your broker account. Equity investments carry market risk.
        </span>
      </div>
    </PageTransition>
  );
}
