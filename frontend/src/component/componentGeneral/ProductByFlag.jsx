import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import useProductStore from '../../store/useProductStore.js';
import useFlagStore from '../../store/useFlagStore.js';
import ProductList from './ProductList.jsx';
import SectionHeading from './SectionHeading.jsx';
import Skeleton from 'react-loading-skeleton';

const ProductByFlag = () => {
  const { homeProducts, loading } = useProductStore();
  const { flags, fetchFlags, loading: flagsLoading } = useFlagStore();

  useEffect(() => {
    if (!flags || flags.length === 0) {
      fetchFlags();
    }
  }, [fetchFlags, flags]);

  const hasFlags = flags && flags.length > 0;
  const hasProducts = Object.keys(homeProducts).length > 0;

  if (loading || flagsLoading || !hasFlags || !hasProducts) {
    return (
      <section className="bg-[var(--ds-husk)] py-10 sm:py-14">
        <div className="ds-container">
          <div className="mx-auto max-w-2xl">
            <div className="mx-auto h-9 w-2/3 max-w-md animate-pulse rounded-full bg-[var(--ds-chaff)]" />
            <div className="mx-auto mt-4 h-4 w-1/2 max-w-sm animate-pulse rounded-full bg-[var(--ds-chaff)]" />
          </div>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="ds-card overflow-hidden">
                <Skeleton height={220} />
                <div className="space-y-2 p-4">
                  <Skeleton height={14} width="80%" />
                  <Skeleton height={18} width="45%" />
                  <Skeleton height={36} className="!rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const visibleFlags = flags.filter(
    (flag) => (homeProducts[flag.name] || []).length > 0,
  );

  if (visibleFlags.length === 0) return null;

  return (
    <section className="bg-[var(--ds-husk)] py-10 sm:py-14">
      <div className="ds-container">
        {visibleFlags.map((flag) => {
          const products = homeProducts[flag.name] || [];
          const encodedFlag = encodeURIComponent(flag.name); // for URL safety
          const viewAllLink = `/shop?page=1&limit=20&flags=${encodedFlag}`;
          const slicedProducts = products.slice(0, 8); // Show max 8

          return (
            <div
              key={flag._id}
              className="[&:not(:first-child)]:mt-12 sm:[&:not(:first-child)]:mt-16"
            >
              <SectionHeading
                id={`flag-${flag._id}`}
                title={flag.name}
                action={
                  products.length > 8 ? (
                    <Link to={viewAllLink} className="ds-btn ds-btn-outline">
                      View all
                    </Link>
                  ) : null
                }
              />
              <ProductList products={slicedProducts} />
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default ProductByFlag;
