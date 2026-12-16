import { Clock, History } from 'lucide-react';

const OrderLastUpdated = ({ order }) => {
  if (!order?.updatedByName && !order?.updatedBy) return null;

  return (
    <div className="min-w-0">
      <div
        className="flex flex-wrap items-center gap-2 px-2 text-sm text-muted-foreground"
        role="status"
        aria-live="polite"
      >
        <History className="size-4 shrink-0" aria-hidden="true" />

        <span className="font-medium">
          Last updated by:{' '}
          <span className="font-semibold text-foreground">
            {order.updatedByName || order.updatedBy}
          </span>
        </span>

        {order.updatedAt && (
          <>
            <Clock className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="text-xs sm:text-sm">
              {new Date(order.updatedAt).toLocaleString()}
            </span>
          </>
        )}
      </div>
    </div>
  );
};

export default OrderLastUpdated;
