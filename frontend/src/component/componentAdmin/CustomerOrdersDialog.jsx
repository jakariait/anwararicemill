import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import axios from 'axios';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import ImageComponent from '../componentGeneral/ImageComponent.jsx';
import CustomerStatusBreakdown from './CustomerStatusBreakdown.jsx';
import { STATUS_META } from '@/utils/orderStatusMeta.js';
import useAuthAdminStore from '../../store/AuthAdminStore';

const formatAmount = (value) =>
  Number(value ?? 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'N/A';

const getImageUrl = (imageName) => {
  if (typeof imageName !== 'string' || !imageName) return '';
  if (imageName.startsWith('blob:') || imageName.startsWith('data:')) {
    return imageName;
  }
  const apiUrl = import.meta.env.VITE_API_URL ?? '';
  return `${apiUrl.replace('/api', '')}/uploads/${imageName}`;
};

const CustomerOrdersDialog = ({ customer, open, onOpenChange }) => {
  const { token } = useAuthAdminStore();
  const apiUrl = import.meta.env.VITE_API_URL;
  const navigate = useNavigate();

  const [customerOrders, setCustomerOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const fetchCustomerOrders = useCallback(async () => {
    if (!customer) return;
    setOrdersLoading(true);
    setCustomerOrders([]);
    try {
      const res = await axios.get(
        `${apiUrl}/orders/customer/${encodeURIComponent(customer.phone)}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setCustomerOrders(res.data.orders || []);
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Failed to fetch customer orders',
      );
      setCustomerOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, [customer, token, apiUrl]);

  useEffect(() => {
    if (open && customer) {
      fetchCustomerOrders();
    } else if (!open) {
      setCustomerOrders([]);
      setOrdersLoading(false);
    }
  }, [open, customer, fetchCustomerOrders]);

  const dialogStatusCounts = useMemo(() => {
    const counts = {};
    customerOrders.forEach((order) => {
      if (order.orderStatus) {
        counts[order.orderStatus] = (counts[order.orderStatus] || 0) + 1;
      }
    });
    return counts;
  }, [customerOrders]);

  const dialogProductSnapshot = useMemo(() => {
    const byProduct = new Map();

    customerOrders.forEach((order) => {
      (order.items || []).forEach((item) => {
        const product =
          item.productId && typeof item.productId === 'object'
            ? item.productId
            : null;
        const name =
          product?.name ||
          item.comboSelections?.map((s) => s.name).join(' + ') ||
          'Unknown product';
        const key =
          product?._id ||
          (typeof item.productId === 'string' ? item.productId : null) ||
          name;
        const image = product?.images?.[0] || product?.thumbnailImage || '';
        const quantity = Number(item.quantity || 0);
        const amount = Number(item.price || 0) * quantity;

        const existing = byProduct.get(key);
        if (existing) {
          existing.quantity += quantity;
          existing.amount += amount;
          if (!existing.image && image) existing.image = image;
        } else {
          byProduct.set(key, { name, image, quantity, amount });
        }
      });
    });

    return [...byProduct.entries()]
      .map(([key, product]) => ({ key, ...product }))
      .sort((a, b) => b.quantity - a.quantity || b.amount - a.amount);
  }, [customerOrders]);

  const dialogTotalSpent = useMemo(
    () =>
      customerOrders.reduce(
        (sum, order) => sum + Number(order.totalAmount || 0),
        0,
      ),
    [customerOrders],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] !max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-8">
            <span className="sr-only">Customer</span>
            <span className="truncate">
              {customer?.fullName || customer?.phone || 'Customer'}
            </span>
            {(customer?.orderCount || 0) > 1 && (
              <Badge
                variant="outline"
                className="shrink-0 gap-1 border-amber-300 bg-amber-50 text-amber-700"
              >
                Repeat
              </Badge>
            )}
          </DialogTitle>
          <DialogDescription className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <span className="sr-only">Phone</span>
              {customer?.phone || 'N/A'}
            </span>
            {customer?.email && (
              <span className="inline-flex items-center gap-1">
                <span className="sr-only">Email</span>
                {customer.email}
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        {ordersLoading ? (
          <div
            className="flex items-center justify-center py-12"
            aria-busy="true"
            aria-live="polite"
          >
            <Loader2 className="size-6 animate-spin" aria-hidden="true" />
            <span className="sr-only">Loading customer orders</span>
          </div>
        ) : customerOrders.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No orders found.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-3 rounded-xl border border-border/60 bg-muted/30 p-3 sm:grid-cols-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Orders
                </p>
                <p className="text-lg font-semibold tabular-nums">
                  {customerOrders.length}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Lifetime value
                </p>
                <p className="text-lg font-semibold tabular-nums">
                  Tk. {formatAmount(dialogTotalSpent)}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Last order
                </p>
                <p className="text-lg font-semibold">
                  {formatDate(customerOrders[0]?.createdAt)}
                </p>
              </div>
            </div>

            <CustomerStatusBreakdown counts={dialogStatusCounts} />

            {dialogProductSnapshot.length > 0 && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Products ordered (all orders)
                  </p>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {dialogProductSnapshot.length} product
                    {dialogProductSnapshot.length > 1 ? 's' : ''} ·{' '}
                    {dialogProductSnapshot.reduce(
                      (sum, product) => sum + product.quantity,
                      0,
                    )}{' '}
                    item
                    {dialogProductSnapshot.reduce(
                      (sum, product) => sum + product.quantity,
                      0,
                    ) === 1
                      ? ''
                      : 's'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 ">
                  {dialogProductSnapshot.map((product) => {
                    const src = getImageUrl(product.image);

                    return (
                      <div
                        key={product.key}
                        className="flex items-center gap-2 rounded-lg border border-border/60 bg-muted/20 p-2"
                        title={`${product.name} — ${product.quantity} unit(s), Tk. ${formatAmount(product.amount)}`}
                      >
                        <span className="relative size-9 shrink-0 overflow-hidden rounded-md border border-border/60 bg-muted">
                          {src ? (
                            <img
                              src={src}
                              alt={product.name}
                              loading="lazy"
                              className="size-full object-cover"
                              onError={(event) => {
                                event.currentTarget.style.display = 'none';
                              }}
                            />
                          ) : (
                            <span className="flex size-full items-center justify-center text-[10px] text-muted-foreground">
                              ?
                            </span>
                          )}
                        </span>
                        <div className="flex min-w-0 flex-col">
                          <span
                            className="truncate text-xs font-medium text-foreground"
                            title={product.name}
                          >
                            {product.name}
                          </span>
                          <span className="text-[10px] tabular-nums text-muted-foreground">
                            ×{product.quantity} · Tk.{' '}
                            {formatAmount(product.amount)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="max-h-[50vh] space-y-3 overflow-y-auto pr-1">
              {customerOrders.map((order) => {
                const statusMeta = STATUS_META[order.orderStatus] ?? {
                  label: order.orderStatus || 'Unknown',
                  className: 'border-border bg-muted text-muted-foreground',
                };
                const isPaid = order.paymentStatus === 'paid';
                const dueAmount = isPaid ? 0 : Number(order.dueAmount || 0);

                return (
                  <Card
                    key={order._id}
                    className="overflow-hidden border border-border/60 shadow-sm"
                  >
                    <CardContent className="space-y-3 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-sm font-semibold tabular-nums">
                              #{order.orderNo}
                            </span>
                            <Badge
                              variant="outline"
                              className={cn(
                                'border capitalize',
                                statusMeta.className,
                              )}
                            >
                              {statusMeta.label}
                            </Badge>
                            <Badge
                              variant="outline"
                              className={cn(
                                'border capitalize',
                                isPaid
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                  : 'border-border bg-muted text-muted-foreground',
                              )}
                            >
                              {order.paymentStatus || 'unpaid'}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {new Date(
                              order.createdAt || order.orderDate,
                            ).toLocaleString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                              hour: 'numeric',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold tabular-nums">
                            Tk. {formatAmount(order.totalAmount)}
                          </p>
                          {dueAmount > 0 && (
                            <p className="text-xs tabular-nums text-destructive">
                              Due Tk. {formatAmount(dueAmount)}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          {order.items?.length || 0} item
                          {(order.items?.length || 0) === 1 ? '' : 's'}
                        </span>
                        {order.paymentMethod && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="capitalize">
                              {order.paymentMethod.replace(/_/g, ' ')}
                            </span>
                          </>
                        )}
                        {order.deliveryMethod && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="capitalize">
                              {order.deliveryMethod.replace(/_/g, ' ')}
                            </span>
                          </>
                        )}
                      </div>

                      {order.items?.length > 0 && (
                        <div className="space-y-1.5 rounded-lg border border-border/40 bg-muted/20 p-2">
                          {order.items.map((item, idx) => (
                            <div
                              key={item._id || idx}
                              className="flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="flex min-w-0 flex-1 items-center gap-2">
                                {item.productId?.images?.[0] ? (
                                  <ImageComponent
                                    imageName={item.productId.images[0]}
                                    className="size-7 shrink-0 rounded object-cover"
                                    skeletonHeight={28}
                                    altName={item.productId.name}
                                  />
                                ) : (
                                  <div className="size-7 shrink-0 rounded bg-muted" />
                                )}
                                <div className="flex min-w-0 flex-col">
                                  <span className="truncate font-medium text-foreground">
                                    {item.productId?.name || 'Unknown Product'}
                                  </span>
                                  {(item.productId?.productCode ||
                                    item.variantId?.attributes?.length > 0) && (
                                    <span className="truncate text-[10px] text-muted-foreground">
                                      {[
                                        item.productId?.productCode,
                                        item.variantId?.attributes
                                          ?.map((a) => a.value)
                                          .join(', '),
                                      ]
                                        .filter(Boolean)
                                        .join(' · ')}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="flex shrink-0 flex-col items-end">
                                <span className="font-medium tabular-nums text-foreground">
                                  Tk.{' '}
                                  {formatAmount(
                                    Number(item.price || 0) *
                                      Number(item.quantity || 0),
                                  )}
                                </span>
                                <span className="text-[10px] text-muted-foreground">
                                  ×{item.quantity} @ Tk.{' '}
                                  {formatAmount(item.price)}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex justify-end">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            onOpenChange(false);
                            navigate(`/admin/orders/${order._id}`);
                          }}
                          className="h-9 gap-1.5"
                        >
                          View order
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default CustomerOrdersDialog;
