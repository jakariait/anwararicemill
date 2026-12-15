import { Truck } from 'lucide-react';

const OrderSummary = ({
  totalItems,
  totalAmount,
  rewardPointsUsed,
  grandTotal,
  formattedTotalAmount,
  showRewardPoints,
  vatAmount,
  vatPercentage,
  totalWeightKg,
}) => {
  return (
    <section
      aria-labelledby="order-summary-heading"
      className="ds-card p-4 sm:p-5"
    >
      <h3
        id="order-summary-heading"
        className="text-lg font-bold italic text-[var(--primaryColor)]"
      >
        Order summary
      </h3>

      <dl className="mt-3 space-y-2 text-sm">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-[var(--ds-ink-soft)]">
            Rice ({totalItems} {totalItems === 1 ? 'pack' : 'packs'})
          </dt>
          <dd className="font-medium tabular-nums text-[var(--primaryColor)]">
            Tk. {formattedTotalAmount(totalAmount)}
          </dd>
        </div>

        {showRewardPoints && rewardPointsUsed > 0 && (
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-[var(--ds-ink-soft)]">
              Reward points{' '}
              <span className="tabular-nums">({rewardPointsUsed} pts)</span>
            </dt>
            <dd className="font-medium tabular-nums text-[var(--ds-green-ink)]">
              − Tk. {formattedTotalAmount(rewardPointsUsed)}
            </dd>
          </div>
        )}

        {vatPercentage > 0 && (
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-[var(--ds-ink-soft)]">
              Tax/VAT ({vatPercentage}%)
            </dt>
            <dd className="font-medium tabular-nums text-[var(--primaryColor)]">
              Tk. {formattedTotalAmount(vatAmount)}
            </dd>
          </div>
        )}

        <div className="flex items-baseline justify-between gap-3">
          <dt className="shrink-0 text-[var(--ds-ink-soft)]">Delivery</dt>
          <dd className="inline-flex items-center gap-1.5 text-right font-medium text-[var(--primaryColor)]">
            <Truck className="size-4 shrink-0" aria-hidden="true" />
            Truck fare by agreement
          </dd>
        </div>

        {totalWeightKg > 0 && (
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-[var(--ds-ink-soft)]">Approx. rice weight</dt>
            <dd className="font-medium tabular-nums text-[var(--primaryColor)]">
              {Number(totalWeightKg).toLocaleString(undefined, {
                maximumFractionDigits: 2,
              })}{' '}
              kg
            </dd>
          </div>
        )}
      </dl>

      <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-dashed border-[var(--ds-chaff)] pt-3">
        <span className="font-semibold text-[var(--primaryColor)]">
          Grand total
        </span>
        <span className="text-xl font-bold tabular-nums text-[var(--primaryColor)]">
          Tk. {formattedTotalAmount(grandTotal)}
        </span>
      </div>
    </section>
  );
};

export default OrderSummary;
