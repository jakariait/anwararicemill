import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useProductStore from '../../store/useProductStore.js';
import ImageComponent from './ImageComponent.jsx';

/* ---------- Edit content here ---------- */
const BRAND = 'Anowara';
const AUTOPLAY_MS = 6000;
const PRODUCT_LIMIT = 5; // hero shows the first N active products

const T = {
  order: 'অর্ডার করুন',
  tag: 'মিল থেকে সরাসরি',
  h1a: 'তাজা চাল,',
  h1b: 'আপনার দরজায়।',
  sub: 'যত্নে প্রক্রিয়াজাত, ২৫ কেজির বস্তায়। খুচরা ও পাইকারি দুই ভাবেই।',
  browse: 'জাতগুলো দেখুন',
  facts: ['২৫ কেজি বস্তা', 'খুচরা ও পাইকারি', 'দৈনিক উৎপাদন'],
  cta: 'দাম ও অর্ডার',
  selected: 'নির্বাচিত',
};

const num = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
const wrap = (i, len) => ((i % len) + len) % len;
const stripHtml = (html) =>
  typeof html === 'string'
    ? html
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    : '';
const fmtPrice = (n) => num(Number(n).toLocaleString());
const bc = (color, pct) => `color-mix(in srgb, var(--${color}) ${pct}%, white)`;
const mix2 = (c1, p1, c2, p2) =>
  `color-mix(in srgb, var(--${c1}) ${p1}%, var(--${c2}) ${p2}%)`;

// Mirrors the price logic in ProductList.jsx: `discount` holds the discounted price.
function priceInfo(product) {
  const variant = product.variants?.[0];
  const raw = variant ? variant.price : product.finalPrice;
  const discounted = variant ? variant.discount : product.finalDiscount;
  if (raw == null && discounted == null) return null;
  const price = Number(discounted) > 0 ? discounted : raw;
  const original =
    Number(discounted) > 0 && Number(discounted) < Number(raw) ? raw : null;
  return { price, original };
}

function ProductImage({ product, className }) {
  return (
    <ImageComponent
      imageName={product.thumbnailImage || product.images?.[0]}
      altName={product.name}
      className={className}
    />
  );
}

export default function Hero() {
  const products = useProductStore((s) => s.products);
  const error = useProductStore((s) => s.error);
  const fetchProducts = useProductStore((s) => s.fetchProducts);
  const [active, setActive] = useState(2);
  const t = T;

  useEffect(() => {
    fetchProducts({ page: 1, limit: PRODUCT_LIMIT });
  }, [fetchProducts]);

  const count = products.length;

  // Keep the active index in range when the product list changes.
  useEffect(() => {
    if (count > 0 && active >= count) setActive(0);
  }, [count, active]);

  const activeIndex = count > 0 ? wrap(active, count) : 0;
  const v = count > 0 ? products[activeIndex] : null;

  // Auto-advance; any click on a tile restarts the timer because `active` changes.
  useEffect(() => {
    if (count <= 1) return undefined;
    const id = setTimeout(
      () => setActive((a) => wrap(a + 1, count)),
      AUTOPLAY_MS,
    );
    return () => clearTimeout(id);
  }, [active, count]);

  const price = v ? priceInfo(v) : null;
  const desc = v ? stripHtml(v.shortDesc) : '';

  return (
    <section
      id="top"
      className="relative  overflow-hidden text-[var(--primaryColor)]"
      style={{
        background:
          'radial-gradient(60% 50% at 70% 40%, color-mix(in srgb, var(--secondaryColor) 16%, white) 0%, transparent 70%), linear-gradient(180deg, color-mix(in srgb, var(--primaryColor) 10%, white) 0%, color-mix(in srgb, var(--secondaryColor) 8%, white) 55%, color-mix(in srgb, var(--secondaryColor) 22%, white) 100%)',
      }}
    >
      <style>{`
        @keyframes heroCircle { from { opacity:0; transform: scale(.82) rotate(-5deg); filter: blur(8px); } to { opacity:1; transform:none; filter: blur(0); } }
        @keyframes heroCard { from { opacity:0; transform: translateY(18px); } to { opacity:1; transform:none; } }
        @keyframes heroFill { from { width:0 } to { width:100% } }
        @keyframes heroSpin { to { transform: rotate(360deg); } }
        @keyframes heroSway { from { transform: rotate(-1.1deg); } to { transform: rotate(1.1deg); } }
        .hero-circle { animation: heroCircle .65s cubic-bezier(.2,.8,.2,1) both; }
        .hero-card { animation: heroCard .5s .18s cubic-bezier(.2,.8,.2,1) both; }
        .hero-fill { animation: heroFill ${AUTOPLAY_MS}ms linear forwards; }
        .hero-orbit { animation: heroSpin 80s linear infinite; }
        .hero-sway { animation: heroSway 6s ease-in-out infinite alternate; }
        @media (prefers-reduced-motion: reduce) { .hero-circle,.hero-card,.hero-fill,.hero-orbit,.hero-sway { animation: none; } .hero-fill { width:100%; } }
      `}</style>

      {/* Main */}
      <div className="relative mx-auto grid max-w-7xl gap-10 px-5 pt-8 lg:grid-cols-2 lg:items-center lg:pt-16">
        <div className="relative z-10">
          <p className="flex items-center gap-3 text-[var(--secondaryColor)]">
            <span className="h-px w-14 bg-[var(--secondaryColor)]" />
            {t.tag}
          </p>
          <h1 className="mt-5 text-5xl font-bold italic leading-[1.15] sm:text-7xl">
            {t.h1a}
            <br />
            <span className="text-[var(--secondaryColor)]">{t.h1b}</span>
          </h1>
          <p className="mt-5 max-w-md text-lg text-[var(--primaryColor)]/75">
            {t.sub}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/shop"
              className="rounded-full bg-[var(--secondaryColor)] px-7 py-3.5 font-semibold text-white shadow-lg shadow-[var(--secondaryColor)]/30 hover:opacity-90"
            >
              {t.order}
            </Link>
            <Link
              to="/shop"
              className="rounded-full border border-[var(--primaryColor)]/20 px-7 py-3.5 font-semibold hover:bg-white/60"
            >
              {t.browse}
            </Link>
          </div>
          <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[var(--primaryColor)]/70">
            {t.facts.map((f) => (
              <li key={f}>
                <span className="mr-2 text-[var(--secondaryColor)]">◆</span>
                {f}
              </li>
            ))}
          </ul>
        </div>

        {/* Visual stage */}
        <div className="@container relative mx-auto h-[420px] w-full max-w-xl sm:h-[540px]">
          <span
            aria-hidden
            style={{ fontSize: '20cqw' }}
            className="pointer-events-none absolute left-0 right-0 -top-4 select-none whitespace-nowrap text-center font-serif text-[10rem] italic leading-none text-[var(--primaryColor)]/75 sm:text-[15rem]"
          >
            {BRAND}
          </span>
          <div
            aria-hidden
            className="hero-orbit absolute left-1/2 top-1/2 h-[88%] w-[88%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[var(--secondaryColor)]/50"
          />
          {!v && (
            <div
              aria-hidden
              className="absolute left-1/2 top-1/2 aspect-square w-[72%] max-w-[420px] -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full bg-white/40"
            />
          )}

          {v && (
            <>
              {/* key remounts the circle so the entrance animation replays on every change */}
              <div className="absolute inset-0 grid place-items-center">
                <div
                  key={`main-${v._id || v.slug}`}
                  className="hero-circle aspect-square w-[72%] max-w-[420px] overflow-hidden rounded-full shadow-2xl ring-4 ring-white/60"
                >
                  <ProductImage
                    product={v}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              <article
                key={`card-${v._id || v.slug}`}
                aria-live="polite"
                className="hero-card absolute -bottom-6 right-0 w-72 rounded-2xl bg-white p-5 shadow-2xl"
              >
                <div className="flex justify-between text-sm text-[var(--secondaryColor)]">
                  <span>{BRAND}™</span>
                  <span>
                    {num(activeIndex + 1)} / {num(count)}
                  </span>
                </div>
                <h2 className="mt-1 text-2xl font-bold italic">{v.name}</h2>
                {desc && (
                  <p className="mt-2 line-clamp-2 text-sm text-[var(--primaryColor)]/70">
                    {desc}
                  </p>
                )}
                {price && (
                  <p className="mt-2 text-lg font-bold text-[var(--secondaryColor)]">
                    ৳{fmtPrice(price.price)}
                    {price.original != null && (
                      <s className="ml-2 text-sm font-normal text-[var(--primaryColor)]/50">
                        ৳{fmtPrice(price.original)}
                      </s>
                    )}
                  </p>
                )}
                <Link
                  to={v.slug ? `/product/${v.slug}` : '/shop'}
                  className="mt-3 inline-block text-sm font-semibold"
                >
                  {t.cta} →
                </Link>
              </article>
            </>
          )}
        </div>
      </div>

      {/* Product tiles */}
      <div className="relative mx-auto mt-16 grid max-w-7xl grid-cols-2 gap-3 px-5 pb-10 sm:grid-cols-5">
        {count > 0
          ? products.map((item, i) => {
              const on = i === activeIndex;
              return (
                <button
                  key={item._id || item.slug}
                  onClick={() => setActive(i)}
                  aria-pressed={on}
                  className={`relative overflow-hidden rounded-2xl border p-4 text-left transition duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--primaryColor)] ${on ? '-translate-y-1 border-[var(--secondaryColor)]/50 bg-white shadow-xl' : 'border-white/60 bg-white/30 hover:bg-white/50'}`}
                >
                  <span
                    aria-hidden
                    className={`absolute left-3 top-1/2 h-7 w-2 -translate-y-1/2 rounded-full transition-colors ${on ? 'bg-[var(--secondaryColor)]' : 'bg-white/80'}`}
                  />
                  <span
                    className="block truncate pl-5 text-xl font-bold italic"
                    title={item.name}
                  >
                    {item.name}
                  </span>
                  <span className="block pl-5 text-sm text-[var(--primaryColor)]/60">
                    {num(i + 1)}
                    {on ? ` · ${t.selected}` : ''}
                  </span>
                  {on && (
                    <span
                      key={`bar-${activeIndex}`}
                      className="hero-fill absolute bottom-0 left-4 h-1 rounded-full bg-[var(--secondaryColor)]"
                    />
                  )}
                </button>
              );
            })
          : !error &&
            Array.from({ length: PRODUCT_LIMIT }).map((_, i) => (
              <div
                key={i}
                aria-hidden
                className="animate-pulse rounded-2xl border border-white/60 bg-white/30 p-4"
              >
                <div className="ml-5 h-6 w-2/3 rounded bg-white/70" />
                <div className="ml-5 mt-2 h-4 w-1/3 rounded bg-white/70" />
              </div>
            ))}
      </div>
    </section>
  );
}
