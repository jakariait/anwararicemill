import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import ImageComponent from './ImageComponent.jsx';
import SectionHeading from './SectionHeading.jsx';
import useCategoryStore from '../../store/useCategoryStore.js';

const Category = ({
  id = 'category',
  ariaLabelledby = 'category-heading',
} = {}) => {
  const { categories, loading } = useCategoryStore();

  useEffect(() => {
    const { fetchCategories } = useCategoryStore.getState();
    if (!categories.length) fetchCategories();
  }, [categories.length]);

  const homeCategories = categories.filter((cat) => cat.showOnHomePage);

  if (loading || !homeCategories.length) return null;

  return (
    <section
      id={id}
      aria-labelledby={ariaLabelledby}
      className="py-10 sm:py-14 brandGradientBg"
    >
      <div className="ds-container">
        <SectionHeading
          id="category-heading"
          title="Rice Categories"
          sub="Quality rice for every kitchen"
          action={
            <Link to="/shop" className="ds-btn ds-btn-outline">
              View all
            </Link>
          }
        />

        {/* Cards */}
        <ul className="grid list-none grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {homeCategories.map((category) => (
            <li key={category._id}>
              <Link
                to={`/shop?category=${encodeURIComponent(category.name)}`}
                aria-label={category.name}
                className="group relative block aspect-[4/5] overflow-hidden rounded-2xl border border-[var(--ds-chaff)] bg-[var(--ds-paddy-soft)] shadow-[var(--ds-shadow-card)] transition duration-300 hover:-translate-y-1 hover:border-[var(--secondaryColor)]/50 hover:shadow-[var(--ds-shadow-card-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--secondaryColor)]"
              >
                {/* Full-bleed image */}
                <div
                  className="absolute inset-0
                             [&>*]:h-full [&>*]:w-full
                             [&_img]:h-full [&_img]:w-full [&_img]:object-cover [&_img]:object-center [&_img]:transition-transform [&_img]:duration-500 group-hover:[&_img]:scale-105"
                >
                  <ImageComponent
                    imageName={category.image}
                    altName={category.name}
                    className="h-full w-full object-cover object-center"
                    skeletonHeight={300}
                  />
                </div>

                {/* Soft fade so the name bar blends into the image */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[color-mix(in_srgb,var(--primaryColor)_45%,black)] to-transparent"
                />

                {/* Compact name bar */}
                <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-[color-mix(in_srgb,var(--primaryColor)_75%,black)] px-3 py-2 backdrop-blur-md sm:inset-x-3 sm:bottom-3 sm:py-2.5">
                  <h3 className="line-clamp-2 text-sm font-bold leading-tight text-white sm:text-base">
                    {category.name}
                  </h3>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default Category;
