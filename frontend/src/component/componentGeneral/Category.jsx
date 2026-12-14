import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import ImageComponent from './ImageComponent.jsx';
import useCategoryStore from '../../store/useCategoryStore.js';

const Category = () => {
  const { categories, loading } = useCategoryStore();

  useEffect(() => {
    const { fetchCategories } = useCategoryStore.getState();
    if (!categories.length) fetchCategories();
  }, [categories.length]);

  const homeCategories = categories.filter((cat) => cat.showOnHomePage);

  if (loading || !homeCategories.length) return null;

  return (
    <section className="py-10 sm:py-14">
      <div className="px-3 sm:px-4 xl:container xl:mx-auto">
        {/* Header */}
        <div className="mb-7 text-center sm:mb-10">
          <p className="flex items-center justify-center gap-3 text-sm font-semibold tracking-wide text-[var(--secondaryColor)]">
            <span className="h-px w-11 bg-[var(--secondaryColor)]/60" />
            পণ্য ক্যাটাগরি
            <span className="h-px w-11 bg-[var(--secondaryColor)]/60" />
          </p>
          <h2 className="mt-2 text-3xl font-bold italic leading-tight text-[var(--primaryColor)] sm:text-4xl lg:text-5xl">
            Quality Rice for Every Kitchen
          </h2>
        </div>

        {/* Cards */}
        <ul className="grid list-none grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {homeCategories.map((category) => (
            <li key={category._id}>
              <Link
                to={`/shop?category=${encodeURIComponent(category.name)}`}
                aria-label={category.name}
                className="group relative block aspect-[4/5] overflow-hidden  border border-[var(--primaryColor)]/10 bg-[color-mix(in_srgb,var(--secondaryColor)_10%,white)] shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[var(--secondaryColor)]/50 hover:shadow-[0_20px_32px_-20px_rgba(0,0,0,.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--secondaryColor)]"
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

                {/* Soft fade so the bar blends into the image */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/45 to-transparent"
                />

                {/* Compact name + button bar */}
                <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-black/55 px-3 py-2 backdrop-blur-md sm:inset-x-3 sm:bottom-3 sm:py-2.5">
                  <h3 className="line-clamp-2 text-sm font-bold leading-tight text-white sm:text-base">
                    {category.name}
                  </h3>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--secondaryColor)] p-1.5 text-xs font-semibold text-white transition group-hover:bg-white group-hover:text-[var(--secondaryColor)] sm:px-3 sm:py-1.5">
                    <span className="hidden sm:inline">View all</span>
                    <ArrowRight
                      className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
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
