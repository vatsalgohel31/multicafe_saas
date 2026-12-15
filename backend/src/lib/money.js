export const VALID_SWEDISH_VAT_BPS = new Set([0, 600, 1200, 2500]);

/**
 * Swedish consumer menu prices (`priceOre`) are VAT-inclusive.
 * Given a VAT-inclusive line total in öre and statutory rate in basis points,
 * compute the VAT component and net subtotal so subtotal + vat === total.
 *
 * @param {number} inclusiveOre
 * @param {number} vatRateBps (0 | 600 | 1200 | 2500)
 */
export function splitVatFromInclusiveOre(inclusiveOre, vatRateBps) {
  if (!Number.isInteger(inclusiveOre) || inclusiveOre < 0) {
    throw new Error('inclusiveOre must be a non-negative integer');
  }
  if (!VALID_SWEDISH_VAT_BPS.has(vatRateBps)) {
    throw new Error(`Invalid Swedish VAT rate bps: ${vatRateBps}`);
  }
  if (vatRateBps === 0 || inclusiveOre === 0) {
    return { subtotalOre: inclusiveOre, vatOre: 0, totalOre: inclusiveOre };
  }
  const vatOre = Math.round((inclusiveOre * vatRateBps) / (10000 + vatRateBps));
  const subtotalOre = inclusiveOre - vatOre;
  return { subtotalOre, vatOre, totalOre: inclusiveOre };
}

/**
 * Aggregate order lines into exact integer öre totals satisfying:
 * totalOre === subtotalOre + vatTotalOre
 *
 * @param {Array<{ unitPriceOre: number, vatRateBps: number, quantity: number }>} lines
 */
export function calculateOrderTotals(lines) {
  let subtotalOre = 0;
  let vatTotalOre = 0;
  let totalOre = 0;

  for (const line of lines) {
    if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
      throw new Error('Line quantity must be a positive integer');
    }
    const lineTotalOre = line.unitPriceOre * line.quantity;
    const split = splitVatFromInclusiveOre(lineTotalOre, line.vatRateBps);
    subtotalOre += split.subtotalOre;
    vatTotalOre += split.vatOre;
    totalOre += split.totalOre;
  }

  return { subtotalOre, vatTotalOre, totalOre };
}
