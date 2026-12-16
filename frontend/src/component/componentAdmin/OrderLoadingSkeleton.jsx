import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';

const OrderLoadingSkeleton = () => (
  <div className="space-y-6" aria-busy="true" aria-live="polite">
    <span className="sr-only">Loading order details</span>
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-2">
        <Skeleton className="h-7 w-44" />
        <Skeleton className="h-4 w-60" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-11 w-32" />
        <Skeleton className="h-11 w-32" />
      </div>
    </div>
    <Card className="border border-border/60 shadow-sm">
      <CardContent className="space-y-6 p-4 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-10 w-24" />
        </div>
        <div className="grid gap-8 sm:grid-cols-2">
          <div className="space-y-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-4 w-40" />
          </div>
          <div className="space-y-2 sm:ml-auto sm:w-52">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-4 w-40" />
          </div>
        </div>
        <Skeleton className="h-56 w-full" />
      </CardContent>
    </Card>
  </div>
);

export default OrderLoadingSkeleton;
