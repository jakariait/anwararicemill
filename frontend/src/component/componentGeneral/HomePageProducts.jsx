import useProductStore from '../../store/useProductStore.js';
import ProductList from './ProductList.jsx';
import SectionHeading from './SectionHeading.jsx';
import Skeleton from 'react-loading-skeleton';
import { Link } from 'react-router-dom';

const HomePageProducts = ({
  showVariants = true,
  showVariantPrice = true,
  showVariantQuantity = true,
  showVariantAddToCart = true,
  id = 'all-products',
  ariaLabelledby = 'all-products',
}) => {
  const homeProducts = useProductStore((state) => state.homeProducts);
  const loading = useProductStore((state) => state.homeProductsLoading);

  const products = Array.isArray(homeProducts)
    ? homeProducts
    : Object.values(homeProducts || {}).flat();

  if (loading) {
    return (
      <section className="brandGradientBg py-10 sm:py-14">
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

  if (products.length === 0) return null;

  return (
    <section
      aria-labelledby={ariaLabelledby}
      id={id}
      className="brandGradientBg py-10 sm:py-14"
    >
      <div className="ds-container">
        <SectionHeading
          id="all-products"
          eyebrow="Our Rice Range"
          variant="bold"
          title="All Products"
          sub="Fresh, quality rice from our mill, in sizes from 1 kg to 50 kg."
          action={
            <Link to="/shop" className="ds-btn ds-btn-outline">
              Shop now
            </Link>
          }
        />

        <ProductList
          products={products}
          showEyeIcon={false}
          showWishlistButton={false}
          showVariants={showVariants}
          showVariantPrice={showVariantPrice}
          showVariantQuantity={showVariantQuantity}
          showVariantAddToCart={showVariantAddToCart}
          showBuyNow={false}
        />
      </div>
    </section>
  );
};

export default HomePageProducts;
