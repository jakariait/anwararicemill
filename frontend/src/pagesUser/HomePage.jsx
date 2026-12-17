import { Suspense, lazy, useEffect } from 'react';
import CarouselStore from '../store/CarouselStore.js';
import FeatureStore from '../store/FeatureStore.js';
import useProductStore from '../store/useProductStore.js';
import Hero from '../component/componentGeneral/Hero.jsx';
import ErrorBoundary from '#component/componentGeneral/ErrorBoundary.jsx';
import WhyAnowara from '#component/componentGeneral/WhyAnowara.jsx';
import Category from '#component/componentGeneral/Category.jsx';
import HomePageProducts from '#component/componentGeneral/HomePageProducts.jsx';
import ProductionProcess from '#component/componentGeneral/ProductionProcess.jsx';

const Gallery = lazy(() => import('#component/componentGeneral/Gallery.jsx'));
const Certificate = lazy(() => import('#component/componentGeneral/Certificate.jsx'));

const HomePage = () => {
  const { CarouselStoreListRequest } = CarouselStore();
  const { FeatureStoreListRequest } = FeatureStore();
  const { fetchHomeProducts } = useProductStore();

  useEffect(() => {
    CarouselStoreListRequest();
    FeatureStoreListRequest();
    fetchHomeProducts();
  }, []);

  return (
    <ErrorBoundary>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-[var(--secondaryColor)] focus:text-white focus:rounded focus:outline-none focus:shadow-[0_0_0_3px_rgba(5,150,105,0.6)]"
      >
        Skip to main content
      </a>
      <Hero id="hero" aria-labelledby="hero-heading" />
      <WhyAnowara id="why-anowara" aria-labelledby="why-anowara-heading" />
      <ProductionProcess
        id="production-process"
        aria-labelledby="production-process-heading"
      />
      <Category id="category" aria-labelledby="category-heading" />
      <HomePageProducts id="all-products" aria-labelledby="all-products" />
      <main id="main-content">
        <Suspense
          fallback={
            <section className="brandGradientBg py-10 sm:py-14">
              <div className="ds-container">
                <div className="mx-auto h-9 w-2/3 max-w-md animate-pulse rounded-full bg-[var(--ds-chaff)]" />
              </div>
            </section>
          }
        >
          <Gallery
            showOnHome
            maxItems={6}
            showFilter={true}
            showTags={true}
            viewAllUrl="/gallery"
            viewAllText="View All Gallery"
          />
        </Suspense>
        <Suspense
          fallback={
            <section className="brandGradientBg py-10 sm:py-14">
              <div className="ds-container">
                <div className="mx-auto h-9 w-2/3 max-w-md animate-pulse rounded-full bg-[var(--ds-chaff)]" />
              </div>
            </section>
          }
        >
          <Certificate />
        </Suspense>
      </main>
    </ErrorBoundary>
  );
};

export default HomePage;
