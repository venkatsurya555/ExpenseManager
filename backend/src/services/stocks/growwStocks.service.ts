import type {
  GrowwStockQuoteDTO,
  GrowwTopStocksPayloadDTO,
} from '@expensemanager/shared';

const GROWW_TOP_VOLUME_URL = 'https://groww.in/markets/top-volume';
const STOCKS_CACHE_TTL_MS = 5 * 60 * 1000;

interface RawGrowwStock {
  isin?: string;
  companyName?: string;
  companyShortName?: string;
  searchId?: string;
  nseScriptCode?: string;
  bseScriptCode?: string;
  logoUrl?: string;
  ltp?: number;
  close?: number;
  yearHigh?: number;
  yearLow?: number;
  marketCap?: number;
  tag?: string;
}

interface StocksCache {
  fetchedAtMs: number;
  payload: GrowwTopStocksPayloadDTO;
}

let cachedTopStocks: StocksCache | null = null;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export async function getGrowwTopVolumeStocks(
  limit = 10,
  forceRefresh = false
): Promise<GrowwTopStocksPayloadDTO> {
  const safeLimit = Math.min(Math.max(Math.trunc(limit) || 10, 1), 50);
  const nowMs = Date.now();

  if (
    !forceRefresh &&
    cachedTopStocks &&
    nowMs - cachedTopStocks.fetchedAtMs < STOCKS_CACHE_TTL_MS
  ) {
    return {
      ...cachedTopStocks.payload,
      stocks: cachedTopStocks.payload.stocks.slice(0, safeLimit),
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(GROWW_TOP_VOLUME_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; ExpenseManager/1.0)',
        Accept: 'text/html,application/xhtml+xml',
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Groww markets feed returned HTTP ${res.status}`);
    }
    const html = await res.text();
    const match = html.match(
      /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/
    );
    if (!match?.[1]) {
      throw new Error('Unable to locate Groww market payload in response');
    }

    const parsed = JSON.parse(match[1]) as {
      props?: { pageProps?: { stocks?: RawGrowwStock[] } };
    };
    const rawList = parsed.props?.pageProps?.stocks;
    if (!Array.isArray(rawList) || rawList.length === 0) {
      throw new Error('No top-volume stocks present in Groww response');
    }

    const mapped: GrowwStockQuoteDTO[] = rawList
      .filter((s) => s.searchId && s.companyName && typeof s.ltp === 'number')
      .map((s, idx) => {
        const ltp = round2(s.ltp ?? 0);
        const prevClose = round2(s.close ?? ltp);
        const dayChange = round2(ltp - prevClose);
        const dayChangePercent =
          prevClose > 0 ? round2((dayChange / prevClose) * 100) : 0;
        return {
          rank: idx + 1,
          isin: String(s.isin ?? ''),
          companyName: String(s.companyName ?? ''),
          companyShortName: String(s.companyShortName ?? s.companyName ?? ''),
          searchId: String(s.searchId ?? ''),
          nseScriptCode: String(s.nseScriptCode ?? ''),
          bseScriptCode: String(s.bseScriptCode ?? ''),
          logoUrl: String(s.logoUrl ?? ''),
          ltp,
          previousClose: prevClose,
          dayChange,
          dayChangePercent,
          yearHigh: round2(s.yearHigh ?? ltp),
          yearLow: round2(s.yearLow ?? ltp),
          marketCapCr: round2(s.marketCap ?? 0),
          tag: s.tag ? String(s.tag) : undefined,
          growwBuyUrl: `https://groww.in/stocks/${encodeURIComponent(
            String(s.searchId)
          )}`,
        };
      });

    const fullPayload: GrowwTopStocksPayloadDTO = {
      source: 'GROWW',
      sourceUrl: GROWW_TOP_VOLUME_URL,
      timezone: 'Asia/Kolkata',
      fetchedAt: new Date().toISOString(),
      totalAvailable: mapped.length,
      stocks: mapped,
    };

    cachedTopStocks = { fetchedAtMs: nowMs, payload: fullPayload };

    return {
      ...fullPayload,
      stocks: mapped.slice(0, safeLimit),
    };
  } finally {
    clearTimeout(timer);
  }
}
