import React, {
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { useSearchParams } from 'react-router-dom';
import useProductStore from '../../store/useProductStore.js';
import useCategoryStore from '../../store/useCategoryStore.js';
import axios from 'axios';
import { Typography } from '@/components/ui/typography';
import Skeleton from 'react-loading-skeleton';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductList from './ProductList.jsx';

const Product = () => {
  const {
    products,
    totalPages,
    currentPage,
    loading,
    error,
    fetchProducts,
    totalProducts,
  } = useProductStore();

  const { categories } = useCategoryStore();

  const [searchParams, setSearchParams] = useSearchParams();

  const currentFilters = useMemo(
    () => ({
      page: parseInt(searchParams.get('page')) || 1,
      limit: parseInt(searchParams.get('limit')) || 20,
      sort: searchParams.get('sort') || '',
      category: searchParams.get('category') || '',
    }),
    [searchParams],
  );

  const updateFilters = useCallback(
    (newFilters) => {
      const params = new URLSearchParams(searchParams);

      Object.entries(newFilters).forEach(([key, value]) => {
        if (value && value !== '') {
          params.set(key, value);
        } else {
          params.delete(key);
        }
      });

      setSearchParams(params, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const handlePageChange = useCallback(
    (newPage) => {
      updateFilters({ ...currentFilters, page: newPage });
    },
    [currentFilters, updateFilters],
  );

  const handleCategoryChange = useCallback(
    (category) => {
      updateFilters({
        ...currentFilters,
        category,
        page: 1,
      });
    },
    [currentFilters, updateFilters],
  );

  const memoizedCategories = useMemo(() => categories || [], [categories]);

  useEffect(() => {
    fetchProducts(currentFilters);
  }, [currentFilters, fetchProducts]);

  if (error) {
    return (
      <Typography variant="h6" color="error" className="p-4">
        {error}
      </Typography>
    );
  }

  return (
    <div className="xl:container xl:mx-auto px-6 py-5">
      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, idx) => (
            <div key={idx} className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[...Array(4)].map((_, subIdx) => (
                <Skeleton key={subIdx} height={250} width="100%" />
              ))}
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-gray-600">Category:</span>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => handleCategoryChange('')}
                className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                  !currentFilters.category
                    ? 'bg-primary text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                All
              </button>
              {memoizedCategories.map((cat) => (
                <button
                  key={cat._id}
                  onClick={() => handleCategoryChange(cat.name)}
                  className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                    currentFilters.category === cat.name
                      ? 'bg-primary text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {currentFilters.category && (
            <div className="mb-4 flex items-center gap-2">
              <div className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm flex items-center gap-2">
                Category: {currentFilters.category}
                <button
                  onClick={() => handleCategoryChange('')}
                  className="hover:bg-green-200 rounded-full p-0.5"
                  aria-label="Clear category filter"
                >
                  ×
                </button>
              </div>
            </div>
          )}

          {/* Visual separator */}
          <div className="mb-6 border-t border-gray-200" aria-hidden="true" />

          {products.length === 0 && !loading ? (
            <div className="text-center py-20">
              <Typography variant="h6" className="text-gray-500 mb-4">
                No products found{' '}
              </Typography>
              <Typography variant="body2" className="text-gray-400">
                Try selecting a different category
              </Typography>
            </div>
          ) : (
            <ProductList
              products={products}
              showEyeIcon={false}
              showWishlistButton={true}
              showVariants={true}
              showVariantPrice={true}
              showVariantQuantity={true}
              showVariantAddToCart={true}
              showBuyNow={false}
            />
          )}

          {totalPages > 0 && (
            <div className="flex justify-center items-center mt-8 gap-4">
              <button
                onClick={() => handlePageChange(currentFilters.page - 1)}
                disabled={currentFilters.page === 1 || loading}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors
                  ${
                    currentFilters.page === 1 || loading
                      ? 'border-gray-300 text-gray-400 cursor-not-allowed'
                      : 'border-gray-500 hover:bg-gray-100'
                  }`}
                aria-label="Previous page"
              >
                <ChevronLeft size={18} aria-hidden="true" />
                <span className="hidden md:block">Previous</span>
              </button>

              <div className="flex items-center gap-2 text-sm">
                <span>
                  Page {currentFilters.page} of {totalPages}
                </span>
                <span className="hidden md:block text-gray-500">
                  • {totalProducts} Products
                </span>
              </div>

              <button
                onClick={() => handlePageChange(currentFilters.page + 1)}
                disabled={currentFilters.page >= totalPages || loading}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors
                  ${
                    currentFilters.page >= totalPages || loading
                      ? 'border-gray-300 text-gray-400 cursor-not-allowed'
                      : 'border-gray-500 hover:bg-gray-100'
                  }`}
                aria-label="Next page"
              >
                <span className="hidden md:block">Next</span>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Product;
