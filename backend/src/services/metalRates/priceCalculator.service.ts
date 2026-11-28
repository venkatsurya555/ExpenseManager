import type {
  MetalCalculatorInput,
  MetalPurchaseCalculatorResultDTO,
} from '@expensemanager/shared';
import { getDataStore } from '../dataStore.js';
import { STANDARD_BULLION_GST_PERCENT } from './augmont.service.js';
import { refreshMetalRates } from './rateScheduler.service.js';

export async function calculateMetalEstimate(
  input: MetalCalculatorInput
): Promise<MetalPurchaseCalculatorResultDTO> {
  await refreshMetalRates(false);
  const store = getDataStore();
  const latest = await store.getLatestMetalRates({
    metalType: input.metalType,
    purity: input.purity,
  });

  // Only calculate against GRAM pricing (never mix KG into gram calculations)
  const gramRates = latest.filter((r) => r.unit === 'GRAM');
  const preferred =
    gramRates.find((r) => r.rateType === input.preferredRateType) ??
    gramRates.find((r) => r.rateType === 'BUY') ??
    gramRates.find((r) => r.rateType === 'BENCHMARK');

  if (!preferred) {
    return {
      amountInr: input.amountInr,
      metalType: input.metalType,
      purity: input.purity,
      rateSource: null,
      rateType: null,
      applicablePricePerGram: null,
      estimatedQuantityGrams: null,
      gstPercent: STANDARD_BULLION_GST_PERCENT,
      gstAmountInr: 0,
      additionalChargesInr: 0,
      netMetalInvestmentInr: input.amountInr,
      estimatedTotalPayableInr: input.amountInr,
      isEstimate: true,
      dataAvailable: false,
      quoteTimestamp: null,
      disclaimer:
        'Live rate unavailable: authorize IBJA or Augmont API feed before computing executable estimates.',
    };
  }

  // Standard 3% GST applies to physical/digital bullion purchases in India;
  // Benchmark rates (IBJA) are exclusive of GST, so show net investment vs GST breakdown transparently.
  const gstPercent = STANDARD_BULLION_GST_PERCENT;
  const netMetalInvestmentInr =
    Math.round((input.amountInr / (1 + gstPercent / 100)) * 100) / 100;
  const gstAmountInr =
    Math.round((input.amountInr - netMetalInvestmentInr) * 100) / 100;
  const additionalChargesInr = 0;
  const estimatedQuantityGrams = Number(
    (netMetalInvestmentInr / preferred.price).toFixed(4)
  );

  return {
    amountInr: input.amountInr,
    metalType: input.metalType,
    purity: input.purity,
    rateSource: preferred.source,
    rateType: preferred.rateType,
    applicablePricePerGram: preferred.price,
    estimatedQuantityGrams,
    gstPercent,
    gstAmountInr,
    additionalChargesInr,
    netMetalInvestmentInr,
    estimatedTotalPayableInr: input.amountInr,
    isEstimate: true,
    dataAvailable: true,
    quoteTimestamp: preferred.publishedAt,
    disclaimer:
      'Estimate only: calculated from last verified market/provider per-gram rate including 3% bullion GST breakdown. Final executable quantity requires live partner rate lock.',
  };
}
