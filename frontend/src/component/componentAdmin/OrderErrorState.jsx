import { AlertCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const OrderErrorState = ({ message, onRetry }) => (
  <Card className="mx-auto w-full max-w-lg border-destructive/20 shadow-sm">
    <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertCircle className="size-6" aria-hidden="true" />
      </span>
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">Could not load this order</h2>
        <p role="alert" className="text-sm text-muted-foreground">
          {message}
        </p>
      </div>
      <Button type="button" onClick={onRetry} className="h-11">
        Try again
      </Button>
    </CardContent>
  </Card>
);

export default OrderErrorState;
