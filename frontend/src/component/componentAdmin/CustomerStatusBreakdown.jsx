import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { STATUS_META, STATUS_ORDER } from '@/utils/orderStatusMeta.js';

const CustomerStatusBreakdown = ({ counts = {}, className }) => {
  const entries = STATUS_ORDER.filter(
    (status) => Number(counts?.[status]) > 0,
  ).map((status) => [status, Number(counts[status])]);

  if (entries.length === 0) return null;

  return (
    <div className={cn('flex flex-wrap items-center gap-1.5', className)}>
      {entries.map(([status, count]) => {
        const meta = STATUS_META[status] ?? {
          label: status,
          className: 'border-border bg-muted text-muted-foreground',
        };
        return (
          <Badge
            key={status}
            variant="outline"
            className={cn(
              'gap-1 border px-1.5 py-0 text-[10px] font-medium',
              meta.className,
            )}
          >
            <span
              className="size-1.5 rounded-full bg-current"
              aria-hidden="true"
            />
            {meta.label}
            <span className="font-semibold tabular-nums">{count}</span>
          </Badge>
        );
      })}
    </div>
  );
};

export default CustomerStatusBreakdown;
