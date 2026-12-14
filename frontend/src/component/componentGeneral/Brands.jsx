import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import Skeleton from 'react-loading-skeleton';
import ImageComponent from './ImageComponent.jsx';
import SectionHeading from './SectionHeading.jsx';

const apiUrl = import.meta.env.VITE_API_URL;

const Brands = ({ topBrandsOnly = false, showEmptyState = false }) => {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const displayBrands = topBrandsOnly
    ? brands.filter((b) => b.isTopBrand)
    : brands;

  const filteredBrands = (displayBrands || []).filter(
    (brand) =>
      brand && brand.name?.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  useEffect(() => {
    const fetchBrands = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${apiUrl}/brands`);
        if (response.data.success && response.data.data) {
          setBrands(response.data.data);
        }
      } catch (error) {
        console.error('Error fetching brands:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchBrands();
  }, []);

  if (!loading && !showEmptyState && brands.length === 0) return null;
  if (
    !loading &&
    !showEmptyState &&
    topBrandsOnly &&
    displayBrands.length === 0
  )
    return null;

  return (
    <section className="py-10 sm:py-14">
      <div className="ds-container">
        <SectionHeading
          id="brands-heading"
          title={topBrandsOnly ? 'Top Brands' : 'Our Brands'}
          sub={topBrandsOnly ? null : 'Shop from top brands.'}
          action={
            topBrandsOnly ? (
              <Link to="/brands" className="ds-btn ds-btn-outline">
                All Brands
              </Link>
            ) : null
          }
        />

        {!topBrandsOnly && (
          <div className="mb-8">
            <label htmlFor="brand-search" className="sr-only">
              Search brands
            </label>
            <input
              id="brand-search"
              type="text"
              placeholder="Search brands..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="mx-auto block w-full max-w-md rounded-lg border border-[var(--ds-chaff)] bg-white px-4 py-2.5 text-sm text-[var(--primaryColor)] placeholder:text-[var(--ds-ink-soft)] focus:border-[var(--secondaryColor)] focus:outline-none focus:ring-2 focus:ring-[var(--secondaryColor)]/30"
            />
          </div>
        )}

        {loading ? (
          <div
            className={`flex ${topBrandsOnly ? 'overflow-x-auto gap-3 pb-2 scrollbar-hide' : 'flex-wrap justify-center gap-4'}`}
          >
            {Array.from({ length: topBrandsOnly ? 4 : 6 }).map((_, i) => (
              <div
                key={i}
                className={`ds-card overflow-hidden ${topBrandsOnly ? 'w-[120px] shrink-0' : 'w-[calc(50%-0.5rem)] md:w-[calc(25%-0.75rem)] lg:w-[calc(16.666%-0.833rem)] xl:w-[calc(12.5%-0.875rem)]'}`}
              >
                <Skeleton height={topBrandsOnly ? 80 : 160} />
                {!topBrandsOnly && (
                  <div className="p-3">
                    <Skeleton height={16} width="70%" />
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div
            className={`flex ${topBrandsOnly ? 'overflow-x-auto gap-3 pb-2 scrollbar-hide' : 'flex-wrap justify-center gap-4'}`}
          >
            {filteredBrands.length === 0 ? (
              <p className="text-sm text-[var(--ds-ink-soft)]">
                No brands found.
              </p>
            ) : (
              filteredBrands.map((brand) => (
                <Link
                  key={brand._id}
                  to={`/shop?page=1&limit=20&brand=${brand.name}`}
                  className={`group ds-card ds-card-hover shrink-0 overflow-hidden ${topBrandsOnly ? 'w-[100px] md:w-[120px]' : 'w-[calc(50%-0.5rem)] md:w-[calc(25%-0.75rem)] lg:w-[calc(16.666%-0.833rem)] xl:w-[calc(12.5%-0.875rem)]'}`}
                >
                  <div
                    className={`overflow-hidden ${topBrandsOnly ? '' : 'aspect-square'}`}
                  >
                    <ImageComponent
                      imageName={brand.logo}
                      className={`h-full w-full object-contain transition-all duration-300 grayscale-[15%] group-hover:grayscale-0 ${topBrandsOnly ? '' : 'p-5'}`}
                      altName={topBrandsOnly ? brand.name : ''}
                      skeletonHeight={topBrandsOnly ? 80 : 160}
                    />
                  </div>

                  {!topBrandsOnly && (
                    <div className="border-t border-[var(--ds-chaff)] p-3">
                      <h3 className="truncate text-center text-sm font-medium text-[var(--primaryColor)] transition-colors group-hover:text-[var(--ds-green-ink)]">
                        {brand.name}
                      </h3>
                    </div>
                  )}
                </Link>
              ))
            )}
            {topBrandsOnly && filteredBrands.length > 0 && (
              <Link
                to="/shop"
                className="flex w-[100px] shrink-0 items-center justify-center rounded-2xl border border-dashed border-[var(--ds-chaff)] text-sm text-[var(--ds-ink-soft)] transition-colors hover:border-[var(--secondaryColor)] hover:text-[var(--ds-green-ink)] md:w-[120px]"
              >
                View All
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default Brands;
