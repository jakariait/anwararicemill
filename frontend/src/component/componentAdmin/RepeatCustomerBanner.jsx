import { Button } from '@/components/ui/button';
import CustomerStatusBreakdown from './CustomerStatusBreakdown.jsx';
import { Repeat2, History } from 'lucide-react';
import { formatAmount } from '@/utils/formatAmount.js';

const RepeatCustomerBanner = ({
  order,
  onViewHistory,
}) => {
  if (!order || order.customerOrderCount <= 1) return null;

  return (
    <div className="no-print flex flex-col gap-3 rounded-xl border border-amber-300/70 bg-amber-50/80 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-amber-900/60 dark:bg-amber-950/30">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
          <Repeat2 className="size-5" aria-hidden="true" />
        </span>
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
            Repeat customer
          </p>
          <p className="text-sm text-amber-800/80 dark:text-amber-200/70">
            {order.shippingInfo?.fullName || 'This customer'} has
            placed{' '}
            <span className="font-semibold tabular-nums">
              {order.customerOrderCount}
            </span>{' '}
            orders · Tk.{' '}
            <span className="font-semibold tabular-nums">
              {formatAmount(order.customerTotalSpent)}
            </span>{' '}
            lifetime value
          </p>
          <CustomerStatusBreakdown
            counts={order.customerStatusCounts}
            className="pt-1"
          />
        </div>
      </div>
      <Button
        type="button"
        variant="outline"
        onClick={onViewHistory}
        className="h-11 shrink-0 gap-2 border-amber-300 bg-white/70 text-amber-800 hover:bg-white hover:text-amber-900 dark:border-amber-800 dark:bg-transparent dark:text-amber-200 dark:hover:bg-amber-900/30 sm:h-9"
      >
        <History className="size-4" aria-hidden="true" />
        View order history
      </Button>
    </div>
  );
};

export default RepeatCustomerBanner;