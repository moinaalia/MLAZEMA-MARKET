const MAX_DATABASE_INT = 2_147_483_647;

export function calculateOrderTotals(
  items: ReadonlyArray<{ unitPriceKmf: number; quantity: number }>,
  deliveryFeeKmf: number,
) {
  if (!Number.isInteger(deliveryFeeKmf) || deliveryFeeKmf < 0) {
    throw new RangeError("TOTAL_INVALID");
  }

  let subtotalKmf = 0;
  for (const item of items) {
    if (!Number.isInteger(item.unitPriceKmf) || item.unitPriceKmf < 0 || !Number.isInteger(item.quantity) || item.quantity < 1) {
      throw new RangeError("TOTAL_INVALID");
    }
    subtotalKmf += item.unitPriceKmf * item.quantity;
    if (!Number.isSafeInteger(subtotalKmf) || subtotalKmf > MAX_DATABASE_INT) {
      throw new RangeError("TOTAL_INVALID");
    }
  }

  const totalKmf = subtotalKmf + deliveryFeeKmf;
  if (!Number.isSafeInteger(totalKmf) || totalKmf > MAX_DATABASE_INT) {
    throw new RangeError("TOTAL_INVALID");
  }
  return { subtotalKmf, totalKmf };
}