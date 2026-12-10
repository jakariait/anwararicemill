import { useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { debounce } from 'lodash';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, Search } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const apiUrl = import.meta.env.VITE_API_URL;

const ProductSearchDialog = ({
  open,
  onOpenChange,
  onProductSelect,
}) => {
  const productSearchRequestId = useRef(0);
  const [productSearchQuery, setProductSearchQuery] = useState('');
  const [searchedProducts, setSearchedProducts] = useState([]);
  const [productSearchLoading, setProductSearchLoading] = useState(false);

  const debouncedProductSearch = useMemo(
    () =>
      debounce(async (query) => {
        const requestId = ++productSearchRequestId.current;
        setProductSearchLoading(true);
        try {
          const res = await axios.get(
            `${apiUrl}/getAllProductsAdmin?search=${encodeURIComponent(query)}`,
          );
          if (requestId !== productSearchRequestId.current) return;
          setSearchedProducts(res.data.products || []);
        } catch (searchError) {
          if (requestId !== productSearchRequestId.current) return;
          console.error('Failed to search products:', searchError);
          setSearchedProducts([]);
        } finally {
          if (requestId === productSearchRequestId.current) {
            setProductSearchLoading(false);
          }
        }
      }, 500),
    [],
  );

  useEffect(() => {
    if (open) {
      debouncedProductSearch(productSearchQuery);
    }
    return () => debouncedProductSearch.cancel();
  }, [productSearchQuery, debouncedProductSearch, open]);

  useEffect(() => {
    return () => {
      productSearchRequestId.current += 1;
      setProductSearchQuery('');
      setSearchedProducts([]);
      setProductSearchLoading(false);
    };
  }, []);

  const handleProductClick = (product) => {
    onProductSelect(product);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-4 overflow-hidden p-4 sm:max-w-2xl sm:p-6">
        <DialogHeader className="shrink-0 space-y-1.5 pr-8 text-left">
          <DialogTitle className="text-lg leading-snug">
            Add Product to Order
          </DialogTitle>
          <DialogDescription>
            Search for a product by name or code.
          </DialogDescription>
        </DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          <div className="relative shrink-0">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              autoFocus
              type="search"
              aria-label="Search products by name or code"
              placeholder="Search products by name or code…"
              value={productSearchQuery}
              onChange={(e) => setProductSearchQuery(e.target.value)}
              className="h-11 pl-9 pr-10"
            />
            {productSearchLoading && (
              <Loader2
                className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
                aria-hidden="true"
              />
            )}
          </div>
          <span role="status" className="sr-only">
            {productSearchLoading ? 'Searching products' : ''}
          </span>
          <div className="min-h-0 flex-1 overflow-y-auto rounded-lg border border-border/60">
            {productSearchLoading ? (
              <div className="flex min-h-40 items-center justify-center gap-2 p-6 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Searching…
              </div>
            ) : searchedProducts.length > 0 ? (
              <>
                <div className="divide-y divide-border/60 sm:hidden">
                  {searchedProducts.map((product) => {
                    const hasVariants = product.variants?.length > 0;
                    const isCombo =
                      product.isCombo && product.comboProducts?.length > 0;
                    const isUnavailable =
                      !hasVariants && product.finalStock < 1;

                    return (
                      <div key={product._id} className="space-y-3 p-3">
                        <div className="min-w-0 space-y-1">
                          <p className="break-words text-sm font-semibold text-foreground">
                            {product.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {product.productCode
                              ? `${product.productCode} · `
                              : ''}
                            {hasVariants
                              ? 'Multiple variants available'
                              : isCombo
                                ? `Combo pack · Stock: ${product.finalStock}`
                                : `Stock: ${product.finalStock}`}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleProductClick(product)}
                          disabled={isUnavailable}
                          className="h-11 w-full"
                        >
                          {isCombo
                            ? 'Build Combo'
                            : hasVariants
                              ? 'Select Variant'
                              : 'Add'}
                        </Button>
                      </div>
                    );
                  })}
                </div>
                <div className="hidden sm:block">
                  <Table aria-label="Product search results">
                    <TableHeader className="bg-muted/50">
                      <TableRow className="hover:bg-transparent">
                        <TableHead>Product</TableHead>
                        <TableHead>Stock</TableHead>
                        <TableHead className="w-28 text-right">
                          Action
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {searchedProducts.map((product) => {
                        const hasVariants = product.variants?.length > 0;
                        const isCombo =
                          product.isCombo &&
                          product.comboProducts?.length > 0;
                        const isUnavailable =
                          !hasVariants && product.finalStock < 1;

                        return (
                          <TableRow key={product._id}>
                            <TableCell className="font-medium">
                              {product.name}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {hasVariants
                                ? 'Multiple Variants'
                                : isCombo
                                  ? `Combo · Stock: ${product.finalStock}`
                                  : `Stock: ${product.finalStock}`}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => handleProductClick(product)}
                                disabled={isUnavailable}
                                className="h-11 sm:h-8"
                              >
                                {isCombo
                                  ? 'Build Combo'
                                  : hasVariants
                                    ? 'Select Variant'
                                    : 'Add'}
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </>
            ) : (
              <div className="flex min-h-40 items-center justify-center p-6 text-center text-sm text-muted-foreground">
                {productSearchQuery.length > 1
                  ? 'No products found.'
                  : 'Type to search.'}
              </div>
            )}
          </div>
        </div>
        <DialogFooter className="shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-11 w-full sm:h-9 sm:w-auto"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ProductSearchDialog;