import { useCallback, useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import {
  ImageIcon,
  ZoomIn,
  ChevronLeft,
  ChevronRight,
  Tag,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog';
import ImageComponent from './ImageComponent.jsx';

const apiUrl = import.meta.env.VITE_API_URL;

const T = {
  bn: {
    label: 'গ্যালারি',
    h1a: 'মিলের',
    h1b: 'ভেতরে',
    sub: 'আমাদের কারখানা, যন্ত্র আর প্যাকেজিংয়ের কিছু ছবি।',
    empty: 'এই বিভাগে এখনো ছবি নেই।',
    close: 'বন্ধ করুন',
    prev: 'আগের ছবি',
    next: 'পরের ছবি',
  },
  en: {
    label: 'Gallery',
    h1a: 'Inside the',
    h1b: 'mill',
    sub: 'A look at our factory, machinery and packaging.',
    empty: 'No photos in this category yet.',
    close: 'Close',
    prev: 'Previous photo',
    next: 'Next photo',
  },
};

function FilterTabs({ value, onValueChange, tags, lang }) {
  return (
    <div className="flex justify-center overflow-x-auto pb-1">
      <div className="h-auto w-max gap-1 rounded-full bg-[var(--ds-husk)] p-1.5 flex items-center">
        <button
          type="button"
          onClick={() => onValueChange('all')}
          className={`rounded-full px-4 py-2 text-sm transition ${
            value === 'all'
              ? 'bg-[var(--secondaryColor)] text-white shadow-sm'
              : 'text-[var(--ds-ink-soft)] hover:bg-[var(--ds-husk)]'
          } sm:px-6 sm:text-base`}
        >
          {lang === 'bn' ? 'সব' : 'All'}
        </button>
        {tags.map((tagName) => (
          <button
            key={tagName}
            type="button"
            onClick={() => onValueChange(tagName)}
            className={`rounded-full px-4 py-2 text-sm transition capitalize ${
              value === tagName
                ? 'bg-[var(--secondaryColor)] text-white shadow-sm'
                : 'text-[var(--ds-ink-soft)] hover:bg-[var(--ds-husk)]'
            } sm:px-6 sm:text-base`}
          >
            {tagName.charAt(0).toUpperCase() + tagName.slice(1)}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Gallery({
  lang = 'bn',
  showOnHome = false,
  tag = '',
  maxItems = 0,
  showTitle = true,
  showFilter = true,
  showTags = true,
  masonry = true,
  viewAllUrl = '',
  viewAllText = '',
  className = '',
}) {
  const t = T[lang];
  const [images, setImages] = useState([]);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cat, setCat] = useState('all');
  const [open, setOpen] = useState(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const fetchGalleries = async () => {
      try {
        const params = {};
        if (showOnHome) params.showOnHomePage = 'true';
        if (tag) params.tag = tag;

        const { data } = await axios.get(`${apiUrl}/gallery`, { params });
        const galleries = data.data || [];

        setImages(galleries);

        const allTags = galleries.flatMap((g) => g.tags || []);
        const uniqueTags = [...new Set(allTags)];
        setTags(uniqueTags);
      } catch (err) {
        console.error('Failed to load gallery images:', err);
        setTags([]);
      } finally {
        setLoading(false);
      }
    };
    fetchGalleries();
  }, [showOnHome, tag]);

  const visible =
    cat === 'all' ? images : images.filter((i) => i.tags?.includes(cat));

  const displayImages = maxItems > 0 ? visible.slice(0, maxItems) : visible;

  const name = (item) => item.title || 'Untitled';

  const step = useCallback(
    (d) =>
      setOpen((o) =>
        o === null ? o : (o + d + displayImages.length) % displayImages.length,
      ),
    [displayImages.length],
  );

  useEffect(() => {
    if (open === null) return;
    const onKey = (e) => {
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, step]);

  const current = open !== null ? displayImages[open] : null;

  const sectionClass = `bg-[var(--ds-husk)] text-[var(--primaryColor)] py-10 sm:py-14 ${className}`;

  if (loading) {
    return (
      <section
        id="gallery"
        aria-labelledby="gallery-heading"
        className={sectionClass}
      >
        <div className="mx-auto max-w-7xl px-3 sm:px-4">
          <div className="text-center">
            <p className="flex items-center justify-center gap-3 text-sm font-semibold text-[var(--secondaryColor)]">
              <span className="h-px w-11 bg-[var(--secondaryColor)]/60" />
              {t.label}
            </p>
            <h2
              id="gallery-heading"
              className="mt-3 text-3xl font-bold italic leading-tight text-[var(--primaryColor)] sm:text-4xl"
            >
              {t.h1a} <span className="text-[var(--secondaryColor)]">{t.h1b}</span>
            </h2>
          </div>
          <div
            className="mt-8"
            style={masonry ? { columnCount: 2, columnGap: '1rem' } : {}}
          >
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="break-inside-avoid mb-4 aspect-square rounded-xl bg-[var(--ds-chaff)] animate-pulse"
              />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (displayImages.length === 0) {
    return (
      <section
        id="gallery"
        aria-labelledby="gallery-heading"
        className={sectionClass}
      >
        <div className="mx-auto max-w-7xl px-3 sm:px-4">
          <div className="text-center">
            <p className="flex items-center justify-center gap-3 text-sm font-semibold text-[var(--secondaryColor)]">
              <span className="h-px w-11 bg-[var(--secondaryColor)]/60" />
              {t.label}
            </p>
            <h2
              id="gallery-heading"
              className="mt-3 text-3xl font-bold italic leading-tight text-[var(--primaryColor)] sm:text-4xl"
            >
              {t.h1a} <span className="text-[var(--secondaryColor)]">{t.h1b}</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base text-[var(--ds-ink-soft)] sm:text-lg">
              {t.sub}
            </p>
          </div>
          <p className="mt-12 text-center text-[var(--ds-ink-soft)]">
            {t.empty}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      id="gallery"
      aria-labelledby="gallery-heading"
      className={sectionClass}
    >
      <style>{`
        @keyframes galIn { from { opacity: 0; transform: translateY(22px) scale(.97); } to { opacity: 1; transform: none; } }
        .gal-in { animation: galIn .55s cubic-bezier(.2,.8,.2,1) both; }
        @media (prefers-reduced-motion: reduce) { .gal-in { animation: none; } }
        .masonry-grid {
          column-count: 2;
          column-gap: 1rem;
        }
        @media (min-width: 640px) { .masonry-grid { column-count: 3; } }
        @media (min-width: 1024px) { .masonry-grid { column-count: 4; } }
        @media (min-width: 1280px) { .masonry-grid { column-count: 5; } }
        .masonry-item { break-inside: avoid; margin-bottom: 1rem; }
      `}</style>

      <div className="mx-auto max-w-7xl px-3 sm:px-4">
        {showTitle && (
          <div className="mb-8 sm:mb-12 text-center">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center justify-center gap-3 text-sm font-semibold text-[var(--secondaryColor)]">
                <span className="h-px w-11 bg-[var(--secondaryColor)]/60" />
                {t.label}
              </div>
              {viewAllUrl && (
                <Link
                  to={viewAllUrl}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--secondaryColor)] bg-[var(--secondaryColor)]/10 px-5 py-2 text-sm font-semibold text-[var(--secondaryColor)] transition hover:bg-[var(--secondaryColor)] hover:text-white"
                >
                  {viewAllText ||
                    (lang === 'bn' ? 'সব দেখুন' : 'View All Gallery')}
                </Link>
              )}
            </div>
            <h2
              id="gallery-heading"
              className="text-center text-3xl font-bold italic leading-tight text-[var(--primaryColor)] sm:text-4xl"
            >
              {t.h1a} <span className="text-[var(--secondaryColor)]">{t.h1b}</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-center text-base text-[var(--ds-ink-soft)] sm:text-lg">
              {t.sub}
            </p>
          </div>
        )}

        {showFilter && tags.length > 0 && (
          <FilterTabs
            value={cat}
            onValueChange={setCat}
            tags={tags}
            lang={lang}
          />
        )}

        <div
          ref={containerRef}
          className={
            masonry
              ? 'masonry-grid'
              : 'grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'
          }
          role="list"
        >
          {displayImages.map((item, i) => (
            <div
              key={item._id}
              className={`gal-in masonry-item ${masonry ? '' : ''}`}
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <button
                type="button"
                onClick={() => setOpen(i)}
                aria-label={name(item)}
                className="group relative block w-full overflow-hidden rounded-xl bg-white border border-[var(--ds-chaff)] shadow-sm transition duration-300 hover:shadow-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primaryColor)] sm:rounded-2xl"
              >
                <ImageIcon
                  aria-hidden
                  className="absolute left-1/2 top-1/2 size-8 -translate-x-1/2 -translate-y-1/2 text-[var(--ds-ink-soft)]/20 z-0"
                />
                {item.image ? (
                  <ImageComponent
                    imageName={item.image}
                    className="relative h-auto w-full transition duration-700 group-hover:scale-105 object-cover"
                    skeletonHeight={masonry ? 200 : 160}
                  />
                ) : (
                  <div className="aspect-square flex items-center justify-center">
                    <span className="text-xs text-[var(--ds-ink-soft)]">
                      No Image
                    </span>
                  </div>
                )}
                {showTags && (item.tags || []).length > 0 && (
                  <div className="absolute bottom-0 left-0 right-0 flex flex-wrap gap-1 p-2 bg-gradient-to-t from-[color-mix(in_srgb,var(--primaryColor)_90%,white)] via-[color-mix(in_srgb,var(--primaryColor)_70%,white)] to-transparent">
                    {item.tags.slice(0, 5).map((tagName) => (
                      <span
                        key={tagName}
                        className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium text-white/90 bg-white/10 backdrop-blur-sm rounded-full border border-white/20"
                      >
                        <Tag className="size-2.5" />
                        {tagName}
                      </span>
                    ))}
                    {item.tags.length > 5 && (
                      <span className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium text-white/90 bg-white/10 backdrop-blur-sm rounded-full border border-white/20">
                        +{item.tags.length - 5}
                      </span>
                    )}
                  </div>
                )}
                <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-[color-mix(in_srgb,var(--primaryColor)_80%,white)] to-transparent p-4 pt-12 text-left text-sm font-semibold text-[var(--primaryColor)] opacity-0 transition duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 sm:text-base">
                  {name(item)}
                  <ZoomIn className="size-5 shrink-0" aria-hidden />
                </span>
              </button>
            </div>
          ))}
        </div>
      </div>

      <Dialog open={current !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-5xl overflow-hidden rounded-2xl border-0 bg-[var(--primaryColor)] p-0 text-white">
          <DialogTitle className="sr-only">
            {current ? name(current) : ''}
          </DialogTitle>
          {current && (
            <div className="relative">
              {current.image ? (
                <ImageComponent
                  imageName={current.image}
                  className="gal-in max-h-[78vh] w-full bg-[var(--ds-husk)] object-contain"
                />
              ) : (
                <div className="max-h-[78vh] w-full flex items-center justify-center bg-[var(--ds-husk)]">
                  <span className="text-[var(--ds-ink-soft)]">No Image</span>
                </div>
              )}
              {displayImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label={t.prev}
                    className="absolute left-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[var(--primaryColor)] shadow-lg hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--secondaryColor)]"
                  >
                    <ChevronLeft className="size-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label={t.next}
                    className="absolute right-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[var(--primaryColor)] shadow-lg hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--secondaryColor)]"
                  >
                    <ChevronRight className="size-5" />
                  </button>
                </>
              )}
              <div className="absolute bottom-0 left-0 right-0 p-5 bg-gradient-to-t from-[var(--primaryColor)] to-transparent">
                <div className="max-w-5xl mx-auto">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-lg font-semibold text-white">
                      {name(current)}
                    </h3>
                    <span className="text-white/60 text-sm">
                      {open + 1} / {displayImages.length}
                    </span>
                  </div>
                  {(current.tags || []).length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {current.tags.map((tagName) => (
                        <span
                          key={tagName}
                          className="flex items-center gap-1 px-3 py-1 text-sm font-medium text-white/90 bg-white/10 backdrop-blur-sm rounded-full border border-white/20"
                        >
                          <Tag className="size-3.5" />
                          {tagName}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
