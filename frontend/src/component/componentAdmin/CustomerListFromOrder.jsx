import { useCallback, useEffect, useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Mail,
  MapPin,
  Phone,
  Repeat2,
  Search,
  User,
  Users,
  X,
} from 'lucide-react';
import axios from 'axios';
import { saveAs } from 'file-saver';
import useAuthAdminStore from '../../store/AuthAdminStore';
import { SectionHeader } from '#component/componentAdmin/SectionHeader.jsx';
import CustomerStatusBreakdown from './CustomerStatusBreakdown.jsx';
import CustomerOrdersDialog from './CustomerOrdersDialog.jsx';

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

const STATUS_KEYS = [
  'pending',
  'approved',
  'intransit',
  'delivered',
  'returned',
  'cancelled',
];

const getCustomerStatusCounts = (customer) =>
  STATUS_KEYS.reduce((acc, status) => {
    const count = Number(customer?.[status]) || 0;
    if (count > 0) acc[status] = count;
    return acc;
  }, {});

const formatProductList = (products = []) =>
  products
    .filter((product) => product?.name)
    .map(
      (product) =>
        `${product.name}${
          Number(product.quantity) > 1 ? ` ×${product.quantity}` : ''
        }`,
    )
    .join(', ');

const formatProductPreview = (products = []) => {
  const validProducts = products.filter((product) => product?.name);
  if (validProducts.length === 0) return '';
  const preview = validProducts
    .slice(0, 2)
    .map(
      (product) =>
        `${product.name}${
          Number(product.quantity) > 1 ? ` ×${product.quantity}` : ''
        }`,
    )
    .join(', ');
  return validProducts.length > 2
    ? `${preview} +${validProducts.length - 2}`
    : preview;
};

const getImageUrl = (imageName) => {
  if (typeof imageName !== 'string' || !imageName) return '';
  if (imageName.startsWith('blob:') || imageName.startsWith('data:')) {
    return imageName;
  }
  const apiUrl = import.meta.env.VITE_API_URL ?? '';
  return `${apiUrl.replace('/api', '')}/uploads/${imageName}`;
};

const CustomerListFromOrder = () => {
  const { token } = useAuthAdminStore();
  const apiUrl = import.meta.env.VITE_API_URL;

  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [committedSearch, setCommittedSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [orderDialogOpen, setOrderDialogOpen] = useState(false);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${apiUrl}/orders/customers`, {
        params: { search: committedSearch, page, limit },
        headers: { Authorization: `Bearer ${token}` },
      });
      setCustomers(res.data.customers || []);
      setTotalCustomers(res.data.totalCustomers || 0);
      setTotalPages(res.data.totalPages || 0);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to fetch customers');
    } finally {
      setLoading(false);
    }
  }, [committedSearch, page, limit, token, apiUrl]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const handleSearch = () => {
    const trimmed = search.trim();
    if (trimmed !== committedSearch) {
      setCommittedSearch(trimmed);
      setPage(1);
    }
  };

  const handleClearSearch = () => {
    setSearch('');
    setCommittedSearch('');
    setPage(1);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSearch();
  };

  const handleExportCsv = () => {
    const headers = [
      'SL No',
      'Name',
      'Email',
      'Phone',
      'Address',
      'Total Orders',
      'Products',
      'Total Spent',
      'Pending',
      'Approved',
      'In Transit',
      'Delivered',
      'Returned',
      'Cancelled',
      'Last Order Date',
    ];

    const escapeCsv = (field) => {
      if (field === null || field === undefined) return '';
      let str = String(field);
      str = str.replace(/"/g, '""');
      if (str.search(/("|,|\n)/g) >= 0) str = `"${str}"`;
      return str;
    };

    const csvHeader = headers.map(escapeCsv).join(',');
    const csvRows = customers.map((cus, index) => {
      const row = [
        (page - 1) * limit + index + 1,
        cus.fullName || 'N/A',
        cus.email || 'N/A',
        cus.phone || 'N/A',
        cus.address || 'N/A',
        cus.orderCount || 0,
        formatProductList(cus.products) || 'N/A',
        Number(cus.totalSpent || 0).toFixed(2),
        cus.pending || 0,
        cus.approved || 0,
        cus.intransit || 0,
        cus.delivered || 0,
        cus.returned || 0,
        cus.cancelled || 0,
        cus.lastOrderDate
          ? new Date(cus.lastOrderDate).toLocaleDateString()
          : 'N/A',
      ];
      return row.map(escapeCsv).join(',');
    });

    const csvData = [csvHeader, ...csvRows].join('\n');
    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, 'customers_from_orders.csv');
  };

  const handleViewOrders = (customer) => {
    setSelectedCustomer(customer);
    setOrderDialogOpen(true);
  };

  const repeatOnPage = useMemo(
    () => customers.filter((customer) => (customer.orderCount || 0) > 1).length,
    [customers],
  );

  const startEntry = totalCustomers === 0 ? 0 : (page - 1) * limit + 1;
  const endEntry = Math.min(page * limit, totalCustomers);

  return (
    <div className="space-y-6">
      <SectionHeader title={'Customers from Orders'} />

      <Card className="border border-border/60 shadow-sm">
        <CardContent className="flex flex-col gap-3 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex w-full flex-col gap-2 sm:flex-row lg:max-w-md">
            <div className="relative flex-1">
              <label htmlFor="customer-search" className="sr-only">
                Search customers
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="customer-search"
                placeholder="Search by name, phone, email or address…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={handleKeyDown}
                className="h-11 bg-background pl-9 pr-10"
              />
              {search && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Clear search"
                  className="absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <Button
              type="button"
              onClick={handleSearch}
              disabled={!search.trim()}
              className="h-11 shrink-0"
            >
              Search
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleExportCsv}
              disabled={customers.length === 0}
              className="h-11 gap-2"
            >
              <Download className="size-4" aria-hidden="true" />
              Export CSV
            </Button>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-muted-foreground">
                Rows
              </span>
              <Select
                value={String(limit)}
                onValueChange={(value) => {
                  setLimit(Number(value));
                  setPage(1);
                }}
              >
                <SelectTrigger
                  aria-label="Customers per page"
                  className="h-11 w-20 bg-background"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[5, 10, 20, 50].map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Users className="size-4" aria-hidden="true" />
          <span className="font-medium text-foreground tabular-nums">
            {totalCustomers}
          </span>
          customer{totalCustomers === 1 ? '' : 's'}
        </span>
        {repeatOnPage > 0 && (
          <Badge
            variant="outline"
            className="gap-1 border-amber-300 bg-amber-50 text-amber-700"
          >
            <Repeat2 className="size-3" aria-hidden="true" />
            {repeatOnPage} repeat on this page
          </Badge>
        )}
      </div>

      <Card className="overflow-hidden border border-border/60 shadow-sm">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table className="min-w-[1000px]">
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead className="h-12 w-12">#</TableHead>
                  <TableHead className="h-12">Customer</TableHead>
                  <TableHead className="hidden h-12 md:table-cell">
                    Contact
                  </TableHead>
                  <TableHead className="hidden h-12 2xl:table-cell">
                    Address
                  </TableHead>
                  <TableHead className="h-12">Orders</TableHead>
                  <TableHead className="hidden h-12 lg:table-cell">
                    Products
                  </TableHead>
                  <TableHead className="hidden h-12 xl:table-cell">
                    Status
                  </TableHead>
                  <TableHead className="h-12 text-right">Total Spent</TableHead>
                  <TableHead className="hidden h-12 md:table-cell">
                    Last Order
                  </TableHead>
                  <TableHead className="h-12 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: limit }).map((_, rowIndex) => (
                    <TableRow key={rowIndex}>
                      {Array.from({ length: 10 }).map((__, cellIndex) => (
                        <TableCell key={cellIndex}>
                          <Skeleton className="h-5 w-full" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : customers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="py-12">
                      <div className="flex flex-col items-center gap-2 text-center">
                        <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                          <Users className="size-6" aria-hidden="true" />
                        </span>
                        <p className="font-medium">No customers found</p>
                        <p className="max-w-sm text-sm text-muted-foreground">
                          {committedSearch
                            ? 'Try a different search term or clear the search.'
                            : 'Customers will appear here once orders are placed.'}
                        </p>
                        {committedSearch && (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={handleClearSearch}
                            className="mt-2 h-11"
                          >
                            Clear search
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  customers.map((cus, index) => {
                    const isRepeat = (cus.orderCount || 0) > 1;
                    return (
                      <TableRow
                        key={cus.phone}
                        className="transition-colors hover:bg-muted/40"
                      >
                        <TableCell className="text-muted-foreground tabular-nums">
                          {(page - 1) * limit + index + 1}
                        </TableCell>
                        <TableCell>
                          <div className="flex min-w-0 flex-col gap-1">
                            <div className="flex min-w-0 items-center gap-1.5">
                              <User className="size-4 shrink-0 text-muted-foreground" />
                              <span className="truncate font-medium">
                                {cus.fullName || 'N/A'}
                              </span>
                              {isRepeat ? (
                                <Badge
                                  variant="outline"
                                  className="shrink-0 gap-1 border-amber-300 bg-amber-50 px-1.5 py-0 text-[10px] font-semibold text-amber-700"
                                >
                                  <Repeat2
                                    className="size-3"
                                    aria-hidden="true"
                                  />
                                  Repeat
                                </Badge>
                              ) : (
                                <Badge
                                  variant="outline"
                                  className="shrink-0 border-sky-200 bg-sky-50 px-1.5 py-0 text-[10px] font-medium text-sky-700"
                                >
                                  New
                                </Badge>
                              )}
                            </div>
                            <span className="inline-flex items-center gap-1 text-xs tabular-nums text-muted-foreground md:hidden">
                              <Phone className="size-3" aria-hidden="true" />
                              {cus.phone || 'N/A'}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <div className="flex min-w-0 flex-col gap-1 text-sm">
                            <span className="inline-flex items-center gap-1.5">
                              <Phone
                                className="size-3.5 shrink-0 text-muted-foreground"
                                aria-hidden="true"
                              />
                              <span className="tabular-nums text-muted-foreground">
                                {cus.phone || 'N/A'}
                              </span>
                            </span>
                            {cus.email && (
                              <span className="inline-flex items-center gap-1.5">
                                <Mail
                                  className="size-3.5 shrink-0 text-muted-foreground"
                                  aria-hidden="true"
                                />
                                <span className="truncate text-muted-foreground">
                                  {cus.email}
                                </span>
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="hidden max-w-[240px] 2xl:table-cell">
                          {cus.address ? (
                            <span
                              className="flex items-center gap-1.5 text-sm text-muted-foreground"
                              title={cus.address}
                            >
                              <MapPin
                                className="size-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span className="truncate">{cus.address}</span>
                            </span>
                          ) : (
                            <span className="text-sm text-muted-foreground">
                              N/A
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="secondary"
                            className="tabular-nums"
                            title={`${cus.orderCount || 0} order(s)`}
                          >
                            {cus.orderCount || 0}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          {cus.products?.length ? (
                            <div
                              className="flex w-full max-w-[240px] flex-col gap-1"
                              title={formatProductList(cus.products)}
                            >
                              <div className="flex items-center gap-1">
                                {cus.products.slice(0, 4).map((product) => {
                                  const src = getImageUrl(product.image);
                                  return (
                                    <span
                                      key={product.productId || product.name}
                                      className="relative size-7 shrink-0 overflow-hidden rounded-md border border-border/60 bg-muted"
                                    >
                                      {src ? (
                                        <img
                                          src={src}
                                          alt={product.name}
                                          loading="lazy"
                                          className="size-full object-cover"
                                          onError={(event) => {
                                            event.currentTarget.style.display =
                                              'none';
                                          }}
                                        />
                                      ) : (
                                        <span className="flex size-full items-center justify-center text-[9px] text-muted-foreground">
                                          ?
                                        </span>
                                      )}
                                      {Number(product.quantity) > 1 && (
                                        <span className="absolute -bottom-px -right-px rounded-sm bg-foreground/90 px-[3px] text-[8px] font-semibold leading-[13px] text-background tabular-nums">
                                          {product.quantity}
                                        </span>
                                      )}
                                    </span>
                                  );
                                })}
                                {cus.products.length > 4 && (
                                  <span className="text-xs font-medium text-muted-foreground">
                                    +{cus.products.length - 4}
                                  </span>
                                )}
                              </div>
                              <span className="block truncate text-xs text-muted-foreground">
                                {formatProductPreview(cus.products)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">
                              N/A
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="hidden xl:table-cell">
                          <CustomerStatusBreakdown
                            counts={getCustomerStatusCounts(cus)}
                          />
                        </TableCell>
                        <TableCell className="text-right font-medium tabular-nums">
                          Tk. {formatAmount(cus.totalSpent)}
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                          {formatDate(cus.lastOrderDate)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewOrders(cus)}
                            className="h-11 gap-1.5 sm:h-8"
                          >
                            <Eye className="size-4" aria-hidden="true" />
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-muted/30 p-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm tabular-nums text-muted-foreground">
          Showing {startEntry} to {endEntry} of {totalCustomers} customer
          {totalCustomers === 1 ? '' : 's'}
          {committedSearch && ' (filtered)'}
        </p>
        <nav
          aria-label="Customers pagination"
          className="flex items-center justify-center gap-1"
        >
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Previous page"
            disabled={page <= 1 || loading}
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            className="h-11 w-11 sm:h-9 sm:w-9"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Button>
          <span className="px-2 text-sm tabular-nums text-muted-foreground">
            Page {totalPages === 0 ? 1 : page} of {totalPages || 1}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Next page"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((prev) => prev + 1)}
            className="h-11 w-11 sm:h-9 sm:w-9"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        </nav>
      </div>

      <CustomerOrdersDialog
        customer={selectedCustomer}
        open={orderDialogOpen}
        onOpenChange={setOrderDialogOpen}
      />
    </div>
  );
};

export default CustomerListFromOrder;
