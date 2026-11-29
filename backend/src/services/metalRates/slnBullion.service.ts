export interface SlnBullionLiveRates {
  gold24kPerGram: number;
  silver999PerGram: number;
  silver999PerKg: number;
  goldUsdPerOz: number | null;
  silverUsdPerOz: number | null;
  usdInr: number | null;
  fetchedAt: string;
  sourceUrl: string;
}

const SLN_BCAST_URL =
  'https://bcast.slnbullion.com/VOTSBroadcastStreaming/Services/xml/GetLiveRateByTemplateID/sln';

function parsePositiveNum(raw?: string): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/,/g, '').trim();
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Fetches live domestic Indian Gold (per 10g -> per gram) and Silver (per kg -> per gram)
 * quotes published by SLN Bullion (https://slnbullion.in/).
 */
export async function fetchSlnBullionLiveRates(
  timeoutMs = 8000
): Promise<SlnBullionLiveRates> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(SLN_BCAST_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; ExpenseManager/1.0)',
        Accept: 'text/plain, */*',
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`SLN Bullion feed returned HTTP ${res.status}`);
    }
    const text = await res.text();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    let indiaGold10g: number | null = null;
    let indiaSilverKg: number | null = null;
    let goldUsdPerOz: number | null = null;
    let silverUsdPerOz: number | null = null;
    let usdInr: number | null = null;

    for (const line of lines) {
      const cols = line.split('\t').map((c) => c.trim());
      if (cols.length < 4) continue;
      const code = cols[0];
      const name = cols[1].toLowerCase();
      const bid = parsePositiveNum(cols[2]);
      const ask = parsePositiveNum(cols[3]);
      const price = ask ?? bid;
      if (!price) continue;

      if (code === '141' || name.includes('india gold')) {
        indiaGold10g = price;
      } else if (code === '1632' || name.includes('india silver')) {
        indiaSilverKg = price;
      } else if (code === '137' || name === 'gold($)') {
        goldUsdPerOz = price;
      } else if (code === '138' || name === 'silver($)') {
        silverUsdPerOz = price;
      } else if (code === '139' || name.startsWith('inr(')) {
        usdInr = price;
      }
    }

    if (!indiaGold10g || !indiaSilverKg) {
      throw new Error('SLN Bullion India Gold or Silver rows missing');
    }

    return {
      gold24kPerGram: Math.round((indiaGold10g / 10) * 100) / 100,
      silver999PerGram: Math.round((indiaSilverKg / 1000) * 100) / 100,
      silver999PerKg: Math.round(indiaSilverKg * 100) / 100,
      goldUsdPerOz,
      silverUsdPerOz,
      usdInr,
      fetchedAt: new Date().toISOString(),
      sourceUrl: 'https://slnbullion.in/',
    };
  } finally {
    clearTimeout(timer);
  }
}
