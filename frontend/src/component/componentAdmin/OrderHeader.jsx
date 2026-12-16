import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { STATUS_META } from '@/utils/orderStatusMeta.js';

const getStatusMeta = (status) =>
  STATUS_META[status] ?? {
    label: 'Unknown',
    className: 'border-border bg-muted text-muted-foreground',
  };

const OrderHeader = ({ order, orderNo, headerActions }) => {
  const orderStatus = getStatusMeta(order?.orderStatus);

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
            Order Details
          </h1>
          {orderNo && (
            <Badge
              variant="outline"
              className="font-mono text-xs tabular-nums text-muted-foreground"
            >
              #{orderNo}
            </Badge>
          )}
          <Badge className={cn('border', orderStatus.className)}>
            {orderStatus.label}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          Review customer information, ordered items, and payment details.
        </p>
      </div>

      <div className="flex flex-col gap-2 no-print sm:items-end">
        <div className="flex items-center gap-2 flex-1 sm:flex-none sm:justify-end">
          {headerActions}
        </div>
      </div>
    </div>
  );
};

export default OrderHeader;
