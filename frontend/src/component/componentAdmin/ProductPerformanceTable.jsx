import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  AlertTriangle,
  ArrowUpRight,
  DollarSign,
  Package,
  PackageSearch,
  Search,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { TablePagination } from '@/components/ui/table-pagination';
import useOrderStore from '../../store/useOrderStore.js';
import useProductStore from '../../store/useProductStore.js';
import { cn } from '@/lib/utils';

const TIMEFRAMES = [
  { value: 'weekly', label: '7 days' },
  { value: 'monthly', label: 'This month' },
  { value: 'yearly', label: 'This year' },
  { value: 'lifetime', label: 'Lifetime' },
  { value: 'custom', label: 'Custom' },
];

const SORTS = [
  { value: 'orders', label: 'Orders' },
  { value: 'units', label: 'Units' },
  { value: 'revenue', label: 'Revenue' },
];

const PAGE_SIZE = 10;
const PRODUCT_FETCH_LIMIT = 10000;

const numberFormatter = new Intl.NumberFormat('en-US');

const formatNumber = (value) => numberFormatter.format(Number(value) || 0);

const formatCurrency = (value) =>
  `৳${numberFormatter.format(Math.round(Number(value) || 0))}`;

const getImageUrl = (imageName) => {
  if (!imageName) return '';
  const apiUrl = import.meta.env.VITE_API_URL ?? '';
  return `${apiUrl.replace('/api', '')}/uploads/${imageName}`;
};

const sortValue = (row, sortBy) =>
  sortBy === 'orders' ? row.ordersCount : row[sortBy];

const rankClass = (index) => {
  if (index === 0) return 'bg-amber-100 text-amber-700';
  if (index === 1) return 'bg-slate-200 text-slate-700';
  if (index === 2) return 'bg-orange-100 text-orange-700';
  return 'bg-muted text-muted-foreground';
};

const StatCard = ({ label, value, icon: Icon }) => (
  <div className="rounded-lg border border-border/60 bg-muted/30 p-3">
    <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
      <Icon className="size-3.5" aria-hidden="true" />
      {label}
    </div>
    <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
  </div>
);

const ProductPerformanceTable = () => {
  const { fetchAllOrdersWithoutPagination, allOrders, orderListLoading } =
    useOrderStore();
  const {
    products: catalogProducts,
    loading: productsLoading,
    fetchProductsAdmin,
  } = useProductStore();
  const [timeframe, setTimeframe] = useState('monthly');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [sortBy, setSortBy] = useState('orders');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);

  useEffect(() => {
    fetchAllOrdersWithoutPagination();
    fetchProductsAdmin({ page: 1, limit: PRODUCT_FETCH_LIMIT });
  }, [fetchAllOrdersWithoutPagination, fetchProductsAdmin]);

  const { rows, summary } = useMemo(() => {
    if (!allOrders?.length && !catalogProducts?.length) {
      return {
        rows: [],
        summary: {
          productCount: 0,
          totalOrders: 0,
          totalUnits: 0,
          totalRevenue: 0,
          lowStockCount: 0,
        },
      };
    }

    const now = dayjs();
    const isInTimeframe = (createdAt) => {
      if (timeframe === 'lifetime') return true;
      if (timeframe === 'custom') {
        if (!customStart && !customEnd) return true;
        const date = dayjs(createdAt);
        if (!date.isValid()) return false;
        if (customStart && date.isBefore(dayjs(customStart).startOf('day'))) {
          return false;
        }
        if (customEnd && date.isAfter(dayjs(customEnd).endOf('day'))) {
          return false;
        }
        return true;
      }
      const date = dayjs(createdAt);
      if (!date.isValid()) return false;
      if (timeframe === 'weekly') return date.isAfter(now.subtract(7, 'day'));
      if (timeframe === 'monthly') return date.isAfter(now.startOf('month'));
      return date.isAfter(now.startOf('year'));
    };

    let windowDays = 365;
    if (timeframe === 'weekly') {
      windowDays = 7;
    } else if (timeframe === 'monthly') {
      windowDays = Math.max(1, now.diff(now.startOf('month'), 'day') + 1);
    } else if (timeframe === 'yearly') {
      windowDays = Math.max(1, now.diff(now.startOf('year'), 'day') + 1);
    } else if (timeframe === 'custom' && customStart) {
      const end = customEnd ? dayjs(customEnd).endOf('day') : now;
      windowDays = Math.max(
        1,
        end.diff(dayjs(customStart).startOf('day'), 'day') + 1,
      );
    }

    const productMap = new Map();
    const orderIds = new Set();
    let totalUnits = 0;
    let totalRevenue = 0;

    allOrders?.forEach((order) => {
      if (order.orderStatus === 'cancelled') return;
      if (!isInTimeframe(order.createdAt)) return;

      const orderId = order._id || order.orderNo;

      order.items?.forEach((item) => {
        const quantity = Number(item.quantity) || 0;
        if (quantity <= 0) return;

        const product =
          item.productId && typeof item.productId === 'object'
            ? item.productId
            : null;
        const key = product?._id
          ? String(product._id)
          : item.productId
            ? String(item.productId)
            : 'unknown-product';

        let row = productMap.get(key);

        if (!row) {
          row = {
            key,
            name: product?.name || 'Unknown Product',
            image: product?.thumbnailImage || product?.images?.[0] || '',
            slug: product?.slug || '',
            isCombo: Boolean(product?.isCombo),
            isInactive: product?.isActive === false,
            stock:
              product?.finalStock !== undefined && product?.finalStock !== null
                ? Number(product.finalStock)
                : null,
            units: 0,
            revenue: 0,
            returnedUnits: 0,
            orders: new Set(),
          };
          productMap.set(key, row);
        }

        const unitPrice = Number(item.price) || 0;

        row.units += quantity;
        row.revenue += unitPrice * quantity;
        if (order.orderStatus === 'returned') row.returnedUnits += quantity;
        if (orderId) row.orders.add(orderId);

        totalUnits += quantity;
        totalRevenue += unitPrice * quantity;
        if (orderId) orderIds.add(orderId);
      });
    });

    catalogProducts?.forEach((product) => {
      const key = String(product._id);

      if (productMap.has(key)) return;

      productMap.set(key, {
        key,
        name: product.name || 'Unknown Product',
        image: product.thumbnailImage || product.images?.[0] || '',
        slug: product.slug || '',
        isCombo: Boolean(product.isCombo),
        isInactive: product.isActive === false,
        stock:
          product.finalStock !== undefined && product.finalStock !== null
            ? Number(product.finalStock)
            : null,
        units: 0,
        revenue: 0,
        returnedUnits: 0,
        orders: new Set(),
      });
    });

    const productRows = [...productMap.values()].map((row) => {
      const restockThreshold = Math.max(
        1,
        Math.ceil((row.units / windowDays) * 14),
      );

      return {
        ...row,
        ordersCount: row.orders.size,
        returnRate: row.units ? (row.returnedUnits / row.units) * 100 : 0,
        share: totalUnits ? (row.units / totalUnits) * 100 : 0,
        restockThreshold,
        isLowStock:
          row.units > 0 && row.stock !== null && row.stock <= restockThreshold,
      };
    });

    productRows.sort((a, b) => b.units - a.units || b.revenue - a.revenue);

    const lowStockCount = productRows.filter((row) => row.isLowStock).length;
    const soldProductCount = productRows.filter((row) => row.units > 0).length;

    return {
      rows: productRows,
      summary: {
        productCount: soldProductCount,
        totalOrders: orderIds.size,
        totalUnits,
        totalRevenue,
        lowStockCount,
      },
    };
  }, [allOrders, catalogProducts, timeframe, customStart, customEnd]);

  const rankedRows = useMemo(
    () =>
      [...rows]
        .sort(
          (a, b) =>
            sortValue(b, sortBy) - sortValue(a, sortBy) ||
            b.revenue - a.revenue ||
            b.units - a.units ||
            a.name.localeCompare(b.name),
        )
        .map((row, index) => ({ ...row, rank: index + 1 })),
    [rows, sortBy],
  );

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query
      ? rankedRows.filter((row) => row.name.toLowerCase().includes(query))
      : rankedRows;
  }, [rankedRows, search]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages - 1);
  const pageRows = filteredRows.slice(
    currentPage * PAGE_SIZE,
    currentPage * PAGE_SIZE + PAGE_SIZE,
  );

  const isLoading = (orderListLoading || productsLoading) && rows.length === 0;
  const today = dayjs().format('YYYY-MM-DD');
  const timeframeLabel =
    timeframe === 'custom'
      ? customStart || customEnd
        ? `${customStart ? dayjs(customStart).format('MMM D, YYYY') : 'Beginning'} – ${
            customEnd ? dayjs(customEnd).format('MMM D, YYYY') : 'Today'
          }`
        : 'all time'
      : TIMEFRAMES.find(
          (option) => option.value === timeframe,
        )?.label.toLowerCase();

  return (
    <Card className="gap-0 overflow-hidden border border-border/60 shadow-sm">
      <CardHeader className="gap-4 border-b pb-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="size-4" aria-hidden="true" />
              Product Performance
            </CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Ranked by {sortBy === 'units' ? 'units sold' : sortBy} for{' '}
              {timeframeLabel}
            </p>
          </div>

          <div className="flex flex-col items-start gap-2 lg:items-end">
            <div className="flex flex-wrap gap-1">
              {TIMEFRAMES.map((option) => (
                <Button
                  key={option.value}
                  variant={timeframe === option.value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    setTimeframe(option.value);
                    setPage(0);
                  }}
                >
                  {option.label}
                </Button>
              ))}
            </div>

            {timeframe === 'custom' && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">From</span>
                  <Input
                    type="date"
                    value={customStart}
                    max={customEnd || today}
                    onChange={(event) => {
                      setCustomStart(event.target.value);
                      setPage(0);
                    }}
                    className="h-8 w-[145px]"
                    aria-label="Start date"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">To</span>
                  <Input
                    type="date"
                    value={customEnd}
                    min={customStart || undefined}
                    max={today}
                    onChange={(event) => {
                      setCustomEnd(event.target.value);
                      setPage(0);
                    }}
                    className="h-8 w-[145px]"
                    aria-label="End date"
                  />
                </div>
                {(customStart || customEnd) && (
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => {
                      setCustomStart('');
                      setCustomEnd('');
                      setPage(0);
                    }}
                  >
                    Clear
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="Products sold"
            value={formatNumber(summary.productCount)}
            icon={Package}
          />
          <StatCard
            label="Orders"
            value={formatNumber(summary.totalOrders)}
            icon={ShoppingCart}
          />
          <StatCard
            label="Units sold"
            value={formatNumber(summary.totalUnits)}
            icon={TrendingUp}
          />
          <StatCard
            label="Revenue"
            value={formatCurrency(summary.totalRevenue)}
            icon={DollarSign}
          />
        </div>

        {summary.lowStockCount > 0 && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <p>
              {summary.lowStockCount} product
              {summary.lowStockCount === 1 ? '' : 's'} may run out within two
              weeks at the current sales rate. Consider restocking soon.
            </p>
          </div>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(0);
              }}
              placeholder="Search products..."
              className="pl-8"
              aria-label="Search products"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Rank by</span>
            <div className="flex rounded-md border p-0.5">
              {SORTS.map((option) => (
                <Button
                  key={option.value}
                  variant={sortBy === option.value ? 'secondary' : 'ghost'}
                  size="xs"
                  onClick={() => {
                    setSortBy(option.value);
                    setPage(0);
                  }}
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full rounded-md" />
            ))}
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
            <PackageSearch className="size-8 text-muted-foreground" />
            <p className="text-sm font-medium">No products found</p>
            <p className="text-xs text-muted-foreground">
              Try a different timeframe or clear the search.
            </p>
          </div>
        ) : (
          <>
            <Table className="min-w-[900px]">
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="w-12 text-center">#</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-right">Orders</TableHead>
                  <TableHead className="text-right">Units sold</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                  <TableHead className="text-right">Returns</TableHead>
                  <TableHead className="text-right">Stock</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageRows.map((row) => {
                  const imageUrl = getImageUrl(row.image);
                  const isLowStock = row.isLowStock;
                  const isOutOfStock = row.stock === 0;

                  return (
                    <TableRow key={row.key}>
                      <TableCell className="text-center">
                        <span
                          className={cn(
                            'inline-flex size-7 items-center justify-center rounded-full text-xs font-semibold',
                            rankClass(row.rank - 1),
                          )}
                        >
                          {row.rank}
                        </span>
                      </TableCell>

                      <TableCell>
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border/60 bg-muted">
                            {imageUrl ? (
                              <img
                                src={imageUrl}
                                alt={row.name}
                                className="size-full object-cover"
                                loading="lazy"
                                onError={(event) => {
                                  event.currentTarget.style.display = 'none';
                                }}
                              />
                            ) : (
                              <Package className="size-4 text-muted-foreground" />
                            )}
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className="max-w-[260px] truncate font-medium"
                                title={row.name}
                              >
                                {row.name}
                              </span>
                              {row.isCombo && (
                                <Badge
                                  variant="outline"
                                  className="text-[10px]"
                                >
                                  Combo
                                </Badge>
                              )}
                              {row.isInactive && (
                                <Badge
                                  variant="destructive"
                                  className="text-[10px]"
                                >
                                  Inactive
                                </Badge>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {row.units > 0
                                ? `${formatCurrency(row.revenue / row.units)} avg / unit`
                                : 'No sales yet'}
                            </p>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="text-right tabular-nums">
                        {formatNumber(row.ordersCount)}
                      </TableCell>

                      <TableCell className="text-right">
                        <span className="font-semibold tabular-nums">
                          {formatNumber(row.units)}
                        </span>
                        <div className="mt-1 flex items-center justify-end gap-2">
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{
                                width: `${Math.min(100, row.share)}%`,
                              }}
                            />
                          </div>
                          <span className="w-10 text-right text-[10px] text-muted-foreground tabular-nums">
                            {row.share.toFixed(1)}%
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="text-right font-medium tabular-nums">
                        {formatCurrency(row.revenue)}
                      </TableCell>

                      <TableCell className="text-right">
                        {row.returnedUnits > 0 ? (
                          <div className="flex flex-col items-end">
                            <span className="font-medium tabular-nums text-destructive">
                              {formatNumber(row.returnedUnits)}
                            </span>
                            <span className="text-[10px] text-muted-foreground tabular-nums">
                              {row.returnRate.toFixed(1)}% rate
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>

                      <TableCell className="text-right">
                        {row.stock === null ? (
                          <span className="text-muted-foreground">—</span>
                        ) : (
                          <div className="flex flex-col items-end gap-1">
                            <span className="tabular-nums">
                              {formatNumber(row.stock)}
                            </span>
                            {isOutOfStock ? (
                              <Badge
                                variant="destructive"
                                className="text-[10px]"
                              >
                                Out of stock
                              </Badge>
                            ) : isLowStock ? (
                              <Badge
                                variant="outline"
                                className="border-amber-300 text-[10px] text-amber-700"
                              >
                                Low stock
                              </Badge>
                            ) : null}
                          </div>
                        )}
                      </TableCell>

                      <TableCell>
                        {row.slug && (
                          <Button
                            asChild
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Edit ${row.name}`}
                          >
                            <Link to={`/admin/edit-product/${row.slug}`}>
                              <ArrowUpRight className="size-4" />
                            </Link>
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            <TablePagination
              count={filteredRows.length}
              page={currentPage}
              rowsPerPage={PAGE_SIZE}
              onPageChange={(_, nextPage) => setPage(nextPage)}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default ProductPerformanceTable;
