import { useState, useEffect, useRef } from 'react';
import Slider from 'react-slick';
import { Link } from 'react-router-dom';
import CarouselStore from '../../store/CarouselStore.js';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Skeleton from 'react-loading-skeleton';
import 'slick-carousel/slick/slick.css';
import 'slick-carousel/slick/slick-theme.css';
import ImageComponent from './ImageComponent.jsx';

const ProductCarousel = () => {
  const {
    CarouselStoreList,
    CarouselStoreListLoading,
    CarouselStoreListError,
  } = CarouselStore();

  const [products, setProducts] = useState([]);
  const sliderRef = useRef(null);

  useEffect(() => {
    if (Array.isArray(CarouselStoreList) && CarouselStoreList.length > 0) {
      setProducts(CarouselStoreList);
    }
  }, [CarouselStoreList]);

  const settings = {
    dots: false,
    infinite: products.length > 1,
    speed: 500,
    slidesToShow: 1,
    slidesToScroll: 1,
    autoplay: products.length > 1,
    autoplaySpeed: 6000,
    pauseOnHover: false,
    arrows: products.length > 1,
    prevArrow: <CustomPrevArrow />,
    nextArrow: <CustomNextArrow />,
  };

  useEffect(() => {
    if (sliderRef.current && products.length > 1) {
      sliderRef.current.slickPlay();
    }
  }, [products]);

  if (CarouselStoreListError) {
    return (
      <section aria-label="Promotions" className="py-10 sm:py-14">
        <div className="ds-container">
          <p className="rounded-2xl border border-[var(--ds-chaff)] bg-[var(--ds-husk)] px-4 py-6 text-center text-sm text-[var(--ds-ink-soft)]">
            Promotions are temporarily unavailable. Please try again later.
          </p>
        </div>
      </section>
    );
  }

  if (CarouselStoreListLoading) {
    return (
      <section aria-label="Promotions" className="py-10 sm:py-14">
        <div className="ds-container">
          <div className="overflow-hidden rounded-2xl border border-[var(--ds-chaff)]">
            <Skeleton height={280} width="100%" />
          </div>
        </div>
      </section>
    );
  }

  if (products.length === 0) return null;

  return (
    <section aria-label="Promotions" className="py-10 sm:py-14">
      <div className="ds-container">
        <div className="relative overflow-hidden rounded-2xl border border-[var(--ds-chaff)] bg-white shadow-[var(--ds-shadow-card)]">
          <Slider ref={sliderRef} {...settings}>
            {products.map((product, index) => {
              const isInternalLink = product.link?.startsWith('/');

              return (
                <div key={index} className="relative">
                  <BannerSlide
                    imgSrc={product.imgSrc}
                    link={product.link}
                    isInternalLink={isInternalLink}
                    alt={`Banner ${index + 1}`}
                    priority={index === 0}
                  />
                </div>
              );
            })}
          </Slider>
        </div>
      </div>
    </section>
  );
};

const BannerSlide = ({ imgSrc, link, isInternalLink, alt, priority }) => {
  const image = (
    <ImageComponent
      imageName={imgSrc}
      className="w-full object-contain"
      skeletonHeight={280}
      altName={alt}
      fetchpriority={priority ? 'high' : undefined}
    />
  );

  if (!link) return image;

  // Internal path -> SPA navigation; external URL -> same tab by default
  if (isInternalLink) {
    return (
      <Link to={link} className="block">
        {image}
      </Link>
    );
  }
  return (
    <a href={link} className="block">
      {image}
    </a>
  );
};

const arrowBtn =
  'absolute top-1/2 z-10 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[var(--primaryColor)] shadow-[0_6px_20px_-6px_rgba(0,0,0,0.25)] transition duration-200 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primaryColor)] sm:grid';

const CustomPrevArrow = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Previous banner"
    className={`${arrowBtn} left-3`}
  >
    <ChevronLeft className="size-5" aria-hidden="true" />
  </button>
);

const CustomNextArrow = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Next banner"
    className={`${arrowBtn} right-3`}
  >
    <ChevronRight className="size-5" aria-hidden="true" />
  </button>
);

export default ProductCarousel;
