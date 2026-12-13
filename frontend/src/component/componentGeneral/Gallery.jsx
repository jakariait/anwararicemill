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
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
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
      <div className="h-auto w-max gap-1 rounded-full bg-[#e8eedb] p-1.5 flex items-center">
        <button
          type="button"
          onClick={() => onValueChange('all')}
          className={`rounded-full px-4 py-2 text-sm transition ${
            value === 'all'
              ? 'bg-[#12301d] text-white shadow-md'
              : 'text-[#12301d]/75 hover:bg-[#d9dfcc]'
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
                ? 'bg-[#12301d] text-white shadow-md'
                : 'text-[#12301d]/75 hover:bg-[#d9dfcc]'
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
        console.error('Failed to fetch gallery images:', err);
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

  if (loading) {
    return (
      <section
        id="gallery"
        aria-labelledby="gallery-heading"
        className={`bg-[#f5f9ec] py-14 text-[#12301d] sm:py-20 ${className}`}
        style={{ fontFamily: "'Hind Siliguri', system-ui, sans-serif" }}
      >
        <div className="mx-auto max-w-7xl px-4">
          <div className="text-center">
            <p className="flex items-center justify-center gap-4 text-sm font-semibold text-[#8a6c1f]">
              <span className="h-px w-12 bg-[#b8963e]" />
              {t.label}
            </p>
            <h2
              id="gallery-heading"
              className="mt-4 text-4xl font-bold sm:text-6xl"
            >
              {t.h1a} <span className="italic text-[#6b5a1e]">{t.h1b}</span>
            </h2>
          </div>
          <div
            className="mt-8"
            style={masonry ? { columnCount: 2, columnGap: '1rem' } : {}}
          >
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="break-inside-avoid mb-4 aspect-square rounded-[1.5rem] bg-gradient-to-br from-[#f1ecd8] to-[#e6ecd2] animate-pulse"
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
        className={`bg-[#f5f9ec] py-14 text-[#12301d] sm:py-20 ${className}`}
        style={{ fontFamily: "'Hind Siliguri', system-ui, sans-serif" }}
      >
        <div className="mx-auto max-w-7xl px-4">
          <div className="text-center">
            <p className="flex items-center justify-center gap-4 text-sm font-semibold text-[#8a6c1f]">
              <span className="h-px w-12 bg-[#b8963e]" />
              {t.label}
            </p>
            <h2
              id="gallery-heading"
              className="mt-4 text-4xl font-bold sm:text-6xl"
            >
              {t.h1a} <span className="italic text-[#6b5a1e]">{t.h1b}</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base text-[#12301d]/70 sm:text-lg">
              {t.sub}
            </p>
          </div>
          <p className="mt-12 text-center text-[#12301d]/60">{t.empty}</p>
        </div>
      </section>
    );
  }

  return (
    <section
      id="gallery"
      aria-labelledby="gallery-heading"
      className={`bg-[#f5f9ec] py-14 text-[#12301d] sm:py-20 ${className}`}
      style={{ fontFamily: "'Hind Siliguri', system-ui, sans-serif" }}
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

      <div className="mx-auto max-w-7xl px-4">
        {showTitle && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center justify-center gap-4 text-sm font-semibold text-[#8a6c1f]">
                <span className="h-px w-12 bg-[#b8963e]" />
                {t.label}
              </div>
              {viewAllUrl && (
                <Link
                  to={viewAllUrl}
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#12301d] rounded-full hover:bg-[#12301d]/90 transition-colors shadow-sm"
                >
                  {viewAllText ||
                    (lang === 'bn' ? 'সব দেখুন' : 'View All Gallery')}
                </Link>
              )}
            </div>
            <h2
              id="gallery-heading"
              className="text-center text-4xl font-bold sm:text-6xl"
            >
              {t.h1a} <span className="italic text-[#6b5a1e]">{t.h1b}</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-center text-base text-[#12301d]/70 sm:text-lg">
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
                className="group relative block w-full overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-[#f1ecd8] to-[#e6ecd2] shadow-sm transition duration-300 hover:shadow-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12301d] sm:rounded-[2rem]"
              >
                <ImageIcon
                  aria-hidden
                  className="absolute left-1/2 top-1/2 size-8 -translate-x-1/2 -translate-y-1/2 text-[#12301d]/20 z-0"
                />
                {item.image ? (
                  <ImageComponent
                    imageName={item.image}
                    className="relative h-auto w-full transition duration-700 group-hover:scale-105 object-cover"
                    skeletonHeight={masonry ? 200 : 160}
                  />
                ) : (
                  <div className="aspect-square flex items-center justify-center">
                    <span className="text-xs text-muted-foreground">
                      No Image
                    </span>
                  </div>
                )}
                {showTags && (item.tags || []).length > 0 && (
                  <div className="absolute bottom-0 left-0 right-0 flex flex-wrap gap-1 p-2 bg-gradient-to-t from-[#12301d]/90 via-[#12301d]/70 to-transparent">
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
                <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-[#12301d]/75 to-transparent p-4 pt-12 text-left text-sm font-semibold text-white opacity-0 transition duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 sm:text-base">
                  {name(item)}
                  <ZoomIn className="size-5 shrink-0" aria-hidden />
                </span>
              </button>
            </div>
          ))}
        </div>
      </div>

      <Dialog open={current !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-5xl overflow-hidden rounded-3xl border-0 bg-[#0f2417] p-0 text-white">
          <DialogTitle className="sr-only">
            {current ? name(current) : ''}
          </DialogTitle>
          {current && (
            <div className="relative">
              {current.image ? (
                <ImageComponent
                  imageName={current.image}
                  className="gal-in max-h-[78vh] w-full bg-[#f1ecd8] object-contain"
                />
              ) : (
                <div className="max-h-[78vh] w-full flex items-center justify-center bg-[#f1ecd8]">
                  <span className="text-muted-foreground">No Image</span>
                </div>
              )}
              {displayImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label={t.prev}
                    className="absolute left-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[#12301d] shadow-lg hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#b8963e]"
                  >
                    <ChevronLeft className="size-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label={t.next}
                    className="absolute right-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[#12301d] shadow-lg hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#b8963e]"
                  >
                    <ChevronRight className="size-5" />
                  </button>
                </>
              )}
              <div className="absolute bottom-0 left-0 right-0 p-5 bg-gradient-to-t from-[#0f2417] to-transparent">
                <div className="max-w-5xl mx-auto">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-lg font-semibold">{name(current)}</h3>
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
