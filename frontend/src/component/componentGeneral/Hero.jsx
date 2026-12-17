// import { useEffect, useState } from 'react';
// import { Link } from 'react-router-dom';
// import useProductStore from '../../store/useProductStore.js';
// import ImageComponent from './ImageComponent.jsx';
//
// /* ---------- Edit content here ---------- */
// const BRAND = 'Anowara';
// const AUTOPLAY_MS = 6000;
// const PRODUCT_LIMIT = 5; // hero shows the first N active products
//
// const T = {
//   order: 'অর্ডার করুন',
//   h1a: 'তাজা চাল,',
//   h1b: 'আপনার দরজায়।',
//   sub: 'যত্নে প্রক্রিয়াজাত, ২৫ কেজির বস্তায়। খুচরা ও পাইকারি দুই ভাবেই।',
//   browse: 'জাতগুলো দেখুন',
//   facts: [
//     'মিল থেকে সরাসরি',
//     '২৫ কেজি বস্তা',
//     'খুচরা ও পাইকারি',
//     'দৈনিক উৎপাদন',
//   ],
//   cta: 'দাম ও অর্ডার',
//   selected: 'নির্বাচিত',
// };
//
// const num = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
// const wrap = (i, len) => ((i % len) + len) % len;
// const stripHtml = (html) =>
//   typeof html === 'string'
//     ? html
//         .replace(/<[^>]*>/g, ' ')
//         .replace(/\s+/g, ' ')
//         .trim()
//     : '';
// const fmtPrice = (n) => num(Number(n).toLocaleString());
//
// // Mirrors the price logic in ProductList.jsx: `discount` holds the discounted price.
// function priceInfo(product) {
//   const variant = product.variants?.[0];
//   const raw = variant ? variant.price : product.finalPrice;
//   const discounted = variant ? variant.discount : product.finalDiscount;
//   if (raw == null && discounted == null) return null;
//   const price = Number(discounted) > 0 ? discounted : raw;
//   const original =
//     Number(discounted) > 0 && Number(discounted) < Number(raw) ? raw : null;
//   return { price, original };
// }
//
// function ProductImage({ product, className }) {
//   return (
//     <ImageComponent
//       imageName={product.thumbnailImage || product.images?.[0]}
//       altName={product.name}
//       className={className}
//     />
//   );
// }
//
// export default function Hero() {
//   const products = useProductStore((s) => s.products);
//   const error = useProductStore((s) => s.error);
//   const fetchProducts = useProductStore((s) => s.fetchProducts);
//   const [active, setActive] = useState(2);
//   const t = T;
//
//   useEffect(() => {
//     fetchProducts({ page: 1, limit: PRODUCT_LIMIT });
//   }, [fetchProducts]);
//
//   const count = products.length;
//
//   // Keep the active index in range when the product list changes.
//   useEffect(() => {
//     if (count > 0 && active >= count) setActive(0);
//   }, [count, active]);
//
//   const activeIndex = count > 0 ? wrap(active, count) : 0;
//   const v = count > 0 ? products[activeIndex] : null;
//
//   // Auto-advance; any click on a tile restarts the timer because `active` changes.
//   useEffect(() => {
//     if (count <= 1) return undefined;
//     const id = setTimeout(
//       () => setActive((a) => wrap(a + 1, count)),
//       AUTOPLAY_MS,
//     );
//     return () => clearTimeout(id);
//   }, [active, count]);
//
//   const price = v ? priceInfo(v) : null;
//   const desc = v ? stripHtml(v.shortDesc) : '';
//
//   return (
//     <section
//       id="top"
//       className="brandGradientBg relative overflow-hidden text-[var(--primaryColor)]"
//     >
//       <style>{`
//         @keyframes heroCircle { from { opacity:0; transform: scale(.82) rotate(-5deg); filter: blur(8px); } to { opacity:1; transform:none; filter: blur(0); } }
//         @keyframes heroCard { from { opacity:0; transform: translateY(18px); } to { opacity:1; transform:none; } }
//         @keyframes heroFill { from { width:0 } to { width:100% } }
//         @keyframes heroSpin { to { transform: rotate(360deg); } }
//         @keyframes heroSway { from { transform: rotate(-1.1deg); } to { transform: rotate(1.1deg); } }
//         .hero-circle { animation: heroCircle .65s cubic-bezier(.2,.8,.2,1) both; }
//         .hero-card { animation: heroCard .5s .18s cubic-bezier(.2,.8,.2,1) both; }
//         .hero-fill { animation: heroFill ${AUTOPLAY_MS}ms linear forwards; }
//         .hero-orbit { animation: heroSpin 80s linear infinite; }
//         .hero-sway { animation: heroSway 6s ease-in-out infinite alternate; }
//         @media (prefers-reduced-motion: reduce) { .hero-circle,.hero-card,.hero-fill,.hero-orbit,.hero-sway { animation: none; } .hero-fill { width:100%; } }
//       `}</style>
//
//       {/* Main */}
//       <div className="ds-container relative grid gap-10 pt-24 lg:grid-cols-2 lg:items-center lg:pt-28">
//         <div className="relative z-10">
//           <h1 className="text-5xl font-bold italic leading-[1.15] sm:text-7xl">
//             {t.h1a}
//             <br />
//             <span className="text-[var(--secondaryColor)]">{t.h1b}</span>
//           </h1>
//           <p className="mt-5 max-w-md text-lg text-[var(--ds-ink-soft)]">
//             {t.sub}
//           </p>
//           <div className="mt-7 flex flex-wrap gap-3">
//             <Link to="/checkout" className="ds-btn ds-btn-primary">
//               {t.order}
//             </Link>
//             <Link to="/shop" className="ds-btn ds-btn-outline">
//               {t.browse}
//             </Link>
//           </div>
//           <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[var(--ds-ink-soft)]">
//             {t.facts.map((f) => (
//               <li key={f} className="flex items-center gap-2">
//                 <span
//                   aria-hidden
//                   className="inline-block size-1.5 shrink-0 rounded-full bg-[var(--ds-green-ink)]"
//                 />
//                 {f}
//               </li>
//             ))}
//           </ul>
//         </div>
//
//         {/* Visual stage */}
//         <div className="@container relative mx-auto h-[420px] w-full max-w-xl sm:h-[540px]">
//           <span
//             aria-hidden
//             style={{ fontSize: '20cqw' }}
//             className="pointer-events-none absolute left-0 right-0 -top-4 select-none whitespace-nowrap text-center font-serif text-[10rem] italic leading-none text-[var(--primaryColor)]/75 sm:text-[15rem]"
//           >
//             {BRAND}
//           </span>
//           <div
//             aria-hidden
//             className="hero-orbit absolute left-1/2 top-1/2 h-[88%] w-[88%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[var(--secondaryColor)]/50"
//           />
//           {!v && (
//             <div
//               aria-hidden
//               className="absolute left-1/2 top-1/2 aspect-square w-[72%] max-w-[420px] -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full bg-white/40"
//             />
//           )}
//
//           {v && (
//             <>
//               {/* key remounts the circle so the entrance animation replays on every change */}
//               <div className="absolute inset-0 grid place-items-center">
//                 <div
//                   key={`main-${v._id || v.slug}`}
//                   className="hero-circle aspect-square w-[72%] max-w-[420px] overflow-hidden rounded-full bg-white/40 p-8 shadow-2xl ring-4 ring-white/60 sm:p-10"
//                 >
//                   <ProductImage
//                     product={v}
//                     className="h-full w-full object-contain"
//                   />
//                 </div>
//               </div>
//
//               <article
//                 key={`card-${v._id || v.slug}`}
//                 aria-live="polite"
//                 className="hero-card ds-card absolute -bottom-6 right-0 w-72 p-5 shadow-2xl"
//               >
//                 <div className="flex justify-between text-sm text-[var(--ds-ink-soft)]">
//                   <span>{BRAND}™</span>
//                   <span>
//                     {num(activeIndex + 1)} / {num(count)}
//                   </span>
//                 </div>
//                 <h2 className="mt-1 text-2xl font-bold italic">{v.name}</h2>
//                 {desc && (
//                   <p className="mt-2 line-clamp-2 text-sm text-[var(--ds-ink-soft)]">
//                     {desc}
//                   </p>
//                 )}
//                 {/*{price && (*/}
//                 {/*  <p className="mt-2 text-lg font-bold text-[var(--ds-green-ink)]">*/}
//                 {/*    ৳{fmtPrice(price.price)}*/}
//                 {/*    {price.original != null && (*/}
//                 {/*      <s className="ml-2 text-sm font-normal text-[var(--ds-ink-soft)]">*/}
//                 {/*        ৳{fmtPrice(price.original)}*/}
//                 {/*      </s>*/}
//                 {/*    )}*/}
//                 {/*  </p>*/}
//                 {/*)}*/}
//                 <Link
//                   to={v.slug ? `/product/${v.slug}` : '/shop'}
//                   className="mt-3 inline-block text-sm font-semibold text-[var(--primaryColor)] underline decoration-[var(--ds-chaff)] underline-offset-4 hover:text-[var(--ds-green-ink)] hover:decoration-[var(--ds-green-ink)]"
//                 >
//                   {t.cta}
//                 </Link>
//               </article>
//             </>
//           )}
//         </div>
//       </div>
//
//       {/* Product tiles */}
//       <div className="ds-container relative mt-16 grid grid-cols-2 gap-3 pb-10 sm:grid-cols-5">
//         {count > 0
//           ? products.map((item, i) => {
//               const on = i === activeIndex;
//               return (
//                 <button
//                   key={item._id || item.slug}
//                   onClick={() => setActive(i)}
//                   aria-pressed={on}
//                   className={`relative overflow-hidden rounded-2xl border p-4 text-left transition duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primaryColor)] ${on ? '-translate-y-1 border-[var(--secondaryColor)]/50 bg-white shadow-xl' : 'border-white/60 bg-white/30 hover:bg-white/50'}`}
//                 >
//                   <span
//                     aria-hidden
//                     className={`absolute left-3 top-1/2 h-7 w-2 -translate-y-1/2 rounded-full transition-colors ${on ? 'bg-[var(--ds-green-ink)]' : 'bg-white/80'}`}
//                   />
//                   <span
//                     className="block truncate pl-5 text-xl font-bold italic"
//                     title={item.name}
//                   >
//                     {item.name}
//                   </span>
//                   <span className="block pl-5 text-sm text-[var(--ds-ink-soft)]">
//                     {num(i + 1)}
//                     {on ? ` · ${t.selected}` : ''}
//                   </span>
//                   {on && (
//                     <span
//                       key={`bar-${activeIndex}`}
//                       className="hero-fill absolute bottom-0 left-4 h-1 rounded-full bg-[var(--ds-green-ink)]"
//                     />
//                   )}
//                 </button>
//               );
//             })
//           : !error &&
//             Array.from({ length: PRODUCT_LIMIT }).map((_, i) => (
//               <div
//                 key={i}
//                 aria-hidden
//                 className="animate-pulse rounded-2xl border border-white/60 bg-white/30 p-4"
//               >
//                 <div className="ml-5 h-6 w-2/3 rounded bg-white/70" />
//                 <div className="ml-5 mt-2 h-4 w-1/3 rounded bg-white/70" />
//               </div>
//             ))}
//       </div>
//     </section>
//   );
// }
//
// import { useEffect, useState } from 'react';
// import { Link } from 'react-router-dom';
// import useProductStore from '../../store/useProductStore.js';
// import ImageComponent from './ImageComponent.jsx';
//
// /* ---------- Edit content here ---------- */
// const BRAND = 'Anowara';
// const AUTOPLAY_MS = 6000;
// const PRODUCT_LIMIT = 5; // hero shows the first N active products
//
// const T = {
//   badge: 'মিল থেকে সরাসরি · প্রতিদিন তাজা',
//   h1a: 'প্রতি দানায়',
//   h1b: 'খাঁটি স্বাদ।',
//   sub: 'নিজস্ব মিলে বাছাই, পরিষ্কার ও মোড়কজাত করা সুগন্ধি চাল — ঘরের জন্য খুচরা, ব্যবসার জন্য পাইকারি।',
//   order: 'এখনই অর্ডার করুন',
//   browse: 'সব জাত দেখুন',
//   stats: [
//     { big: '২৫ কেজি', small: 'প্রিমিয়াম বস্তা' },
//     { big: '১০+ বস্তা', small: 'পাইকারি অর্ডার' },
//     { big: 'সারা দেশে', small: 'হোম ডেলিভারি' },
//   ],
//   kicker: 'আমাদের জাত',
//   cta: 'বিস্তারিত ও দাম',
//   selected: 'চলছে',
//   badgeRound: 'বিশুদ্ধ • সুগন্ধি • ',
// };
//
// const num = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
// const wrap = (i, len) => ((i % len) + len) % len;
// const stripHtml = (html) =>
//   typeof html === 'string'
//     ? html
//         .replace(/<[^>]*>/g, ' ')
//         .replace(/\s+/g, ' ')
//         .trim()
//     : '';
//
// function ProductImage({ product, className }) {
//   return (
//     <ImageComponent
//       imageName={product.thumbnailImage || product.images?.[0]}
//       altName={product.name}
//       className={className}
//     />
//   );
// }
//
// export default function Hero() {
//   const products = useProductStore((s) => s.products);
//   const error = useProductStore((s) => s.error);
//   const fetchProducts = useProductStore((s) => s.fetchProducts);
//   const [active, setActive] = useState(0);
//   const t = T;
//
//   useEffect(() => {
//     fetchProducts({ page: 1, limit: PRODUCT_LIMIT });
//   }, [fetchProducts]);
//
//   const count = products.length;
//
//   useEffect(() => {
//     if (count > 0 && active >= count) setActive(0);
//   }, [count, active]);
//
//   const activeIndex = count > 0 ? wrap(active, count) : 0;
//   const v = count > 0 ? products[activeIndex] : null;
//
//   // Auto-advance; clicking a tile changes `active`, which restarts the timer.
//   useEffect(() => {
//     if (count <= 1) return undefined;
//     const id = setTimeout(
//       () => setActive((a) => wrap(a + 1, count)),
//       AUTOPLAY_MS,
//     );
//     return () => clearTimeout(id);
//   }, [active, count]);
//
//   const desc = v ? stripHtml(v.shortDesc) : '';
//
//   return (
//     <section
//       id="top"
//       className="relative isolate overflow-hidden bg-[var(--primaryColor)] text-white"
//     >
//       <style>{`
//         @keyframes heroArch { from { opacity:0; transform: translateY(28px) scale(.97); } to { opacity:1; transform:none; } }
//         @keyframes heroPop { from { opacity:0; transform: translateY(14px); } to { opacity:1; transform:none; } }
//         @keyframes heroFill { from { width:0 } to { width:100% } }
//         @keyframes heroSpin { to { transform: rotate(360deg); } }
//         @keyframes heroFloat { from { transform: translateY(-6px); } to { transform: translateY(6px); } }
//         .hero-arch { animation: heroArch .7s cubic-bezier(.2,.8,.2,1) both; }
//         .hero-pop { animation: heroPop .5s .2s cubic-bezier(.2,.8,.2,1) both; }
//         .hero-fill { animation: heroFill ${AUTOPLAY_MS}ms linear forwards; }
//         .hero-spin { animation: heroSpin 28s linear infinite; }
//         .hero-float { animation: heroFloat 4s ease-in-out infinite alternate; }
//         @media (prefers-reduced-motion: reduce) { .hero-arch,.hero-pop,.hero-fill,.hero-spin,.hero-float { animation: none; } .hero-fill { width:100%; } }
//       `}</style>
//
//       {/* Decorative background */}
//       <div
//         aria-hidden
//         className="pointer-events-none absolute -left-32 top-10 -z-10 size-[420px] rounded-full bg-[var(--secondaryColor)]/20 blur-3xl"
//       />
//       <div
//         aria-hidden
//         className="pointer-events-none absolute -right-24 bottom-0 -z-10 size-[380px] rounded-full bg-white/10 blur-3xl"
//       />
//       <span
//         aria-hidden
//         className="pointer-events-none absolute inset-x-0 bottom-24 -z-10 select-none text-center font-serif text-[22vw] font-bold italic leading-none text-white/[0.05]"
//       >
//         {BRAND}
//       </span>
//
//       {/* Main */}
//       <div className="ds-container grid items-center gap-12 pb-14 pt-24 lg:grid-cols-12 lg:gap-8 lg:pt-32">
//         {/* Copy */}
//         <div className="lg:col-span-7">
//           <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-sm backdrop-blur">
//             <span className="size-2 rounded-full bg-[var(--secondaryColor)]" />
//             {t.badge}
//           </span>
//
//           <h1 className="mt-6 text-5xl font-bold leading-[1.12] sm:text-6xl lg:text-7xl">
//             {t.h1a}
//             <br />
//             <span className="relative inline-block text-[var(--secondaryColor)]">
//               {t.h1b}
//               <svg
//                 aria-hidden
//                 viewBox="0 0 300 12"
//                 preserveAspectRatio="none"
//                 className="absolute -bottom-2 left-0 h-2.5 w-full"
//               >
//                 <path
//                   d="M2 9 C 60 1, 140 1, 298 8"
//                   fill="none"
//                   stroke="currentColor"
//                   strokeWidth="3"
//                   strokeLinecap="round"
//                 />
//               </svg>
//             </span>
//           </h1>
//
//           <p className="mt-7 max-w-xl text-lg leading-relaxed text-white/75">
//             {t.sub}
//           </p>
//
//           <div className="mt-8 flex flex-wrap gap-3">
//             <Link
//               to="/checkout"
//               className="inline-flex items-center gap-2 rounded-full bg-[var(--secondaryColor)] px-7 py-3.5 font-semibold text-[var(--primaryColor)] shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl"
//             >
//               {t.order}
//               <span aria-hidden>→</span>
//             </Link>
//             <Link
//               to="/shop"
//               className="inline-flex items-center rounded-full border border-white/30 px-7 py-3.5 font-semibold transition hover:bg-white/10"
//             >
//               {t.browse}
//             </Link>
//           </div>
//
//           <dl className="mt-10 grid max-w-xl grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-6">
//             {t.stats.map((s) => (
//               <div key={s.small} className="px-4 first:pl-0">
//                 <dt className="text-xl font-bold sm:text-2xl">{s.big}</dt>
//                 <dd className="mt-1 text-xs text-white/65 sm:text-sm">
//                   {s.small}
//                 </dd>
//               </div>
//             ))}
//           </dl>
//         </div>
//
//         {/* Visual */}
//         <div className="relative mx-auto w-full max-w-md lg:col-span-5 lg:max-w-none">
//           <div className="relative mx-auto aspect-[4/5] w-[80%] sm:w-[70%] lg:w-[84%]">
//             {!v && (
//               <div
//                 aria-hidden
//                 className="absolute inset-0 animate-pulse rounded-t-full rounded-b-3xl bg-white/10"
//               />
//             )}
//
//             {v && (
//               <>
//                 {/* Arch frame; key remounts it so the entrance replays */}
//                 <div
//                   key={`arch-${v._id || v.slug}`}
//                   className="hero-arch absolute inset-0 overflow-hidden rounded-t-full rounded-b-3xl bg-gradient-to-b from-white/90 to-white/60 p-10 shadow-2xl ring-1 ring-white/40"
//                 >
//                   <ProductImage
//                     product={v}
//                     className="h-full w-full object-contain drop-shadow-xl"
//                   />
//                 </div>
//
//                 {/* Rotating seal */}
//                 <div className="hero-float absolute -right-4 top-10 z-10 grid size-24 place-items-center rounded-full bg-[var(--secondaryColor)] text-[var(--primaryColor)] shadow-xl sm:-right-8 sm:size-28">
//                   <svg
//                     viewBox="0 0 100 100"
//                     className="hero-spin absolute inset-0 size-full"
//                     aria-hidden
//                   >
//                     <defs>
//                       <path
//                         id="heroSeal"
//                         d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0"
//                       />
//                     </defs>
//                     <text fontSize="11" fontWeight="700" fill="currentColor">
//                       <textPath href="#heroSeal">
//                         {t.badgeRound.repeat(2)}
//                       </textPath>
//                     </text>
//                   </svg>
//                   <span className="text-lg font-black">{num(25)}</span>
//                 </div>
//
//                 {/* Info card */}
//                 <article
//                   key={`card-${v._id || v.slug}`}
//                   aria-live="polite"
//                   className="hero-pop absolute -bottom-8 -left-4 z-10 w-64 rounded-2xl bg-white p-5 text-[var(--primaryColor)] shadow-2xl sm:-left-10 sm:w-72"
//                 >
//                   <div className="flex items-center justify-between text-xs font-medium text-[var(--ds-ink-soft)]">
//                     <span>{BRAND}™</span>
//                     <span>
//                       {num(activeIndex + 1)} / {num(count)}
//                     </span>
//                   </div>
//                   <h2 className="mt-1 text-2xl font-bold">{v.name}</h2>
//                   {desc && (
//                     <p className="mt-1.5 line-clamp-2 text-sm text-[var(--ds-ink-soft)]">
//                       {desc}
//                     </p>
//                   )}
//                   <Link
//                     to={v.slug ? `/product/${v.slug}` : '/shop'}
//                     className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold underline decoration-[var(--ds-chaff)] underline-offset-4 hover:text-[var(--ds-green-ink)]"
//                   >
//                     {t.cta}
//                     <span aria-hidden>→</span>
//                   </Link>
//                 </article>
//               </>
//             )}
//           </div>
//         </div>
//       </div>
//
//       {/* Variety selector */}
//       <div className="ds-container relative pb-12">
//         <p className="mb-3 text-sm font-semibold tracking-wide text-white/60">
//           {t.kicker}
//         </p>
//         <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0">
//           {count > 0
//             ? products.map((item, i) => {
//                 const on = i === activeIndex;
//                 return (
//                   <button
//                     key={item._id || item.slug}
//                     onClick={() => setActive(i)}
//                     aria-pressed={on}
//                     className={`relative flex min-w-[210px] snap-start items-center gap-3 overflow-hidden rounded-2xl border p-3 text-left transition duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-w-0 ${on ? 'border-[var(--secondaryColor)] bg-white/15 shadow-xl' : 'border-white/15 bg-white/5 hover:bg-white/10'}`}
//                   >
//                     <span className="size-14 shrink-0 overflow-hidden rounded-xl bg-white/90 p-1.5">
//                       <ProductImage
//                         product={item}
//                         className="h-full w-full object-contain"
//                       />
//                     </span>
//                     <span className="min-w-0">
//                       <span
//                         className="block truncate text-base font-bold"
//                         title={item.name}
//                       >
//                         {item.name}
//                       </span>
//                       <span className="block text-xs text-white/65">
//                         {num(i + 1)}
//                         {on ? ` · ${t.selected}` : ''}
//                       </span>
//                     </span>
//                     {on && (
//                       <span
//                         key={`bar-${activeIndex}`}
//                         className="hero-fill absolute bottom-0 left-0 h-1 bg-[var(--secondaryColor)]"
//                       />
//                     )}
//                   </button>
//                 );
//               })
//             : !error &&
//               Array.from({ length: PRODUCT_LIMIT }).map((_, i) => (
//                 <div
//                   key={i}
//                   aria-hidden
//                   className="flex min-w-[210px] animate-pulse items-center gap-3 rounded-2xl border border-white/15 bg-white/5 p-3 sm:min-w-0"
//                 >
//                   <div className="size-14 rounded-xl bg-white/15" />
//                   <div className="flex-1 space-y-2">
//                     <div className="h-4 w-2/3 rounded bg-white/15" />
//                     <div className="h-3 w-1/3 rounded bg-white/15" />
//                   </div>
//                 </div>
//               ))}
//         </div>
//       </div>
//     </section>
//   );
// }

import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play } from 'lucide-react';
import useProductStore from '../../store/useProductStore.js';
import ImageComponent from './ImageComponent.jsx';

/* ---------- Edit content here ---------- */
const BRAND = 'Anowara';
const AUTOPLAY_MS = 6000;
const PRODUCT_LIMIT = 5; // hero shows the first N active products

const T = {
  eyebrow: 'নিজস্ব মিলের বাছাই চাল',
  h1a: 'ভাতের থালায়',
  h1b: 'ঘরের স্বাদ।',
  sub: 'ধান থেকে প্যাকেট — সবটাই আমাদের মিলে। সুগন্ধি, ঝরঝরে চাল পৌঁছে যাবে আপনার ঘরে বা দোকানে।',
  order: 'অর্ডার করুন',
  browse: 'জাতগুলো দেখুন',
  nowShowing: 'এখন দেখছেন',
  cta: 'দাম ও বিস্তারিত',
  ticker: [
    '২৫ কেজি প্রিমিয়াম বস্তা',
    'খুচরা ও পাইকারি',
    'মিল থেকে সরাসরি',
    'সারা দেশে ডেলিভারি',
    'আর্দ্রতা পরীক্ষিত',
    'দৈনিক তাজা উৎপাদন',
  ],
};

// Falling grain decoration (deterministic, no randomness on render)
const GRAINS = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 73) % 100}%`,
  delay: `${-((i * 1.7) % 9)}s`,
  dur: `${9 + ((i * 3) % 7)}s`,
  size: 5 + (i % 4) * 2,
}));

const num = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
const wrap = (i, len) => ((i % len) + len) % len;
const stripHtml = (html) =>
  typeof html === 'string'
    ? html
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    : '';

function ProductImage({ product, className }) {
  return (
    <ImageComponent
      imageName={product.thumbnailImage || product.images?.[0]}
      altName={product.name}
      className={className}
    />
  );
}

export default function Hero({
  id = 'hero',
  ariaLabelledby = 'hero-heading',
} = {}) {
  const products = useProductStore((s) => s.products);
  const error = useProductStore((s) => s.error);
  const fetchProducts = useProductStore((s) => s.fetchProducts);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef(null);
  const t = T;

  useEffect(() => {
    fetchProducts({ page: 1, limit: PRODUCT_LIMIT });
  }, [fetchProducts]);

  const count = products.length;

  useEffect(() => {
    if (count > 0 && active >= count) setActive(0);
  }, [count, active]);

  const activeIndex = count > 0 ? wrap(active, count) : 0;
  const v = count > 0 ? products[activeIndex] : null;

  // Auto-advance; clicking an item changes `active` and restarts the timer.
  useEffect(() => {
    if (count <= 1 || paused) return undefined;
    timerRef.current = window.setTimeout(
      () => setActive((a) => wrap(a + 1, count)),
      AUTOPLAY_MS,
    );
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [active, count, paused]);

  const desc = v ? stripHtml(v.shortDesc) : '';

  // Mouse parallax (desktop only; harmless on touch)
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    e.currentTarget.style.setProperty('--mx', x.toFixed(3));
    e.currentTarget.style.setProperty('--my', y.toFixed(3));
  };
  const onLeave = (e) => {
    e.currentTarget.style.setProperty('--mx', 0);
    e.currentTarget.style.setProperty('--my', 0);
  };

  return (
    <section
      id={id}
      aria-labelledby={ariaLabelledby}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative isolate brandGradientBg overflow-hidden bg-[var(--ds-rice,#faf6ec)] text-[var(--primaryColor)]"
    >
      <style>{`
        @keyframes heroBlob {
          0%,100% { border-radius: 58% 42% 55% 45% / 48% 56% 44% 52%; transform: rotate(0deg); }
          33% { border-radius: 42% 58% 46% 54% / 55% 42% 58% 45%; transform: rotate(8deg); }
          66% { border-radius: 52% 48% 38% 62% / 44% 58% 42% 56%; transform: rotate(-6deg); }
        }
        @keyframes heroSwap {
          from { opacity: 0; clip-path: inset(0 100% 0 0 round 32px); transform: translateX(40px) rotate(8deg) scale(.92); }
          to   { opacity: 1; clip-path: inset(0 0 0 0 round 0); transform: none; }
        }
        @keyframes heroName {
          from { opacity: 0; transform: translateY(40%); }
          to   { opacity: 1; transform: none; }
        }
        @keyframes heroUp {
          from { opacity: 0; transform: translateY(22px); }
          to   { opacity: 1; transform: none; }
        }
        @keyframes heroRing { from { stroke-dashoffset: 113.1; } to { stroke-dashoffset: 0; } }
        @keyframes heroFall {
          0%   { transform: translateY(-20px) rotate(0deg); opacity: 0; }
          10%  { opacity: .55; }
          100% { transform: translateY(760px) rotate(260deg); opacity: 0; }
        }
        @keyframes heroTicker { to { transform: translateX(-50%); } }
        .hero-blob { animation: heroBlob 14s ease-in-out infinite; }
        .hero-swap { animation: heroSwap .8s cubic-bezier(.2,.8,.2,1) both; }
        .hero-name { animation: heroName .7s cubic-bezier(.2,.8,.2,1) both; }
        .hero-up { animation: heroUp .7s cubic-bezier(.2,.8,.2,1) both; }
        .hero-ring { stroke-dasharray: 113.1; animation: heroRing ${AUTOPLAY_MS}ms linear forwards; }
        .hero-grain { animation: heroFall linear infinite; }
        .hero-ticker { animation: heroTicker 32s linear infinite; }
        .hero-parallax { transform: translate3d(calc(var(--mx,0) * 16px), calc(var(--my,0) * 12px), 0) rotate(calc(var(--mx,0) * 3deg)); transition: transform .25s ease-out; }
        @media (prefers-reduced-motion: reduce) {
          .hero-blob,.hero-swap,.hero-name,.hero-up,.hero-ring,.hero-grain,.hero-ticker { animation: none; }
          .hero-ring { stroke-dashoffset: 0; }
          .hero-parallax { transform: none; }
        }
      `}</style>

      {/* Falling grains */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        {GRAINS.map((g, i) => (
          <span
            key={i}
            className="hero-grain absolute top-0 rounded-[50%] bg-[var(--secondaryColor)]/60"
            style={{
              left: g.left,
              width: g.size,
              height: g.size * 1.8,
              animationDelay: g.delay,
              animationDuration: g.dur,
            }}
          />
        ))}
      </div>

      <div className="ds-container grid items-center gap-10 pb-16 pt-24 lg:grid-cols-[1fr_1.15fr] lg:gap-6 lg:pt-32">
        {/* Copy */}
        <div className="relative z-10">
          <p className="hero-up inline-flex items-center gap-3 text-sm font-semibold tracking-wide text-[var(--ds-green-ink)]">
            <span className="h-px w-10 bg-[var(--ds-green-ink)]" />
            {t.eyebrow}
          </p>

          <h1
            className="hero-up mt-5 text-5xl font-extrabold leading-[1.1] sm:text-6xl xl:text-7xl"
            style={{ animationDelay: '.1s' }}
          >
            {t.h1a}
            <br />
            <span className="relative inline-block">
              <span className="relative z-10 text-[var(--secondaryColor)]">
                {t.h1b}
              </span>
              <span
                aria-hidden
                className="absolute inset-x-0 bottom-1 -z-0 h-3 rounded-full bg-[var(--secondaryColor)]/20"
              />
            </span>
          </h1>

          <p
            className="hero-up mt-6 max-w-md text-lg leading-relaxed text-[var(--ds-ink-soft)]"
            style={{ animationDelay: '.2s' }}
          >
            {t.sub}
          </p>

          <div
            className="hero-up mt-8 flex flex-wrap items-center gap-4"
            style={{ animationDelay: '.3s' }}
          >
            <Link
              to="/checkout"
              className="group inline-flex items-center gap-3 rounded-full bg-[var(--primaryColor)] py-2 pl-7 pr-2 font-semibold text-white shadow-lg transition hover:shadow-xl"
            >
              {t.order}
              <span
                aria-hidden
                className="grid size-10 place-items-center rounded-full bg-[var(--secondaryColor)] text-[var(--primaryColor)] transition group-hover:translate-x-1"
              >
                →
              </span>
            </Link>
            <Link
              to="/shop"
              className="font-semibold underline decoration-[var(--secondaryColor)] decoration-2 underline-offset-8 transition hover:text-[var(--ds-green-ink)]"
            >
              {t.browse}
            </Link>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Resume carousel' : 'Pause carousel'}
              aria-pressed={paused}
              className="ml-3 size-8 rounded-full border border-[var(--ds-chaff)] bg-white text-[var(--primaryColor)] shadow-sm transition hover:bg-[var(--ds-chaff)]"
            >
              {paused ? (
                <Play className="size-4 ml-0.5" />
              ) : (
                <Pause className="size-4" />
              )}
            </button>
          </div>

          {/* Active product mini card */}
          {v && (
            <Link
              key={`mini-${v._id || v.slug}`}
              to={v.slug ? `/product/${v.slug}` : '/shop'}
              aria-live="polite"
              className="hero-up mt-10 flex max-w-sm items-center gap-4 rounded-2xl border border-[var(--ds-chaff)] bg-white/70 p-3 pr-5 backdrop-blur transition hover:bg-white"
              style={{ animationDelay: '.4s' }}
            >
              <span className="size-16 shrink-0 overflow-hidden rounded-xl bg-[var(--ds-rice,#faf6ec)] p-1.5">
                <ProductImage
                  product={v}
                  className="h-full w-full object-contain"
                />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-medium text-[var(--ds-ink-soft)]">
                  {t.nowShowing}
                </span>
                <span className="block truncate text-lg font-bold">
                  {v.name}
                </span>
                {desc && (
                  <span className="line-clamp-1 text-sm text-[var(--ds-ink-soft)]">
                    {desc}
                  </span>
                )}
                <span className="mt-0.5 inline-block text-sm font-semibold text-[var(--ds-green-ink)]">
                  {t.cta} →
                </span>
              </span>
            </Link>
          )}
        </div>

        {/* Stage */}
        <div className="relative grid grid-cols-[1fr_auto] items-center gap-2 sm:gap-6">
          <div
            onMouseMove={onMove}
            onMouseLeave={onLeave}
            className="relative mx-auto aspect-square w-full max-w-[560px]"
          >
            {/* morphing blob */}
            <div
              aria-hidden
              className="hero-blob absolute inset-[6%] bg-gradient-to-br from-[var(--secondaryColor)]/35 via-white/70 to-[var(--ds-chaff)]/60 shadow-inner"
            />

            {/* giant outlined name */}
            {/*{v && (*/}
            {/*  <span*/}
            {/*    key={`name-${v._id || v.slug}`}*/}
            {/*    aria-hidden*/}
            {/*    className="hero-name pointer-events-none absolute inset-x-0 top-[6%] select-none whitespace-nowrap text-center font-serif text-[18cqw] font-black italic leading-none text-transparent sm:text-8xl lg:text-[9rem]"*/}
            {/*    style={{ WebkitTextStroke: '2px rgba(0,0,0,.12)' }}*/}
            {/*  >*/}
            {/*    {v.name}*/}
            {/*  </span>*/}
            {/*)}*/}

            {!v && (
              <div
                aria-hidden
                className="absolute inset-[10%] animate-pulse rounded-full bg-white/60"
              />
            )}

            {v && (
              <div className="hero-parallax absolute inset-0 grid place-items-center">
                <div
                  key={`img-${v._id || v.slug}`}
                  className="hero-swap h-[78%] w-[78%]"
                >
                  <ProductImage
                    product={v}
                    className="h-full w-full object-contain drop-shadow-[0_30px_30px_rgba(0,0,0,.25)]"
                  />
                </div>
              </div>
            )}

            {/* brand tag */}
            <span className="absolute bottom-[4%] left-[2%] rounded-full bg-[var(--primaryColor)] px-4 py-1.5 text-sm font-semibold text-white shadow-lg">
              {BRAND}™
            </span>
          </div>

          {/* Vertical number rail */}
          <ol className="flex flex-col gap-3 sm:gap-4">
            {count > 0
              ? products.map((item, i) => {
                  const on = i === activeIndex;
                  return (
                    <li key={item._id || item.slug}>
                      <button
                        onClick={() => setActive(i)}
                        aria-pressed={on}
                        aria-label={item.name}
                        title={item.name}
                        className="group flex items-center gap-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--primaryColor)]"
                      >
                        <span className="relative grid size-11 place-items-center sm:size-12">
                          <svg
                            viewBox="0 0 40 40"
                            className="absolute inset-0 size-full -rotate-90"
                            aria-hidden
                          >
                            <circle
                              cx="20"
                              cy="20"
                              r="18"
                              fill="none"
                              strokeWidth="2"
                              className="stroke-[var(--ds-chaff)]"
                            />
                            {on && (
                              <circle
                                key={`ring-${activeIndex}`}
                                cx="20"
                                cy="20"
                                r="18"
                                fill="none"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                className="hero-ring stroke-[var(--ds-green-ink)]"
                              />
                            )}
                          </svg>
                          <span
                            className={`text-sm font-bold transition ${on ? 'text-[var(--primaryColor)]' : 'text-[var(--ds-ink-soft)] group-hover:text-[var(--primaryColor)]'}`}
                          >
                            {num(i + 1)}
                          </span>
                        </span>
                        {/*<span*/}
                        {/*  className={`hidden max-w-[110px] truncate text-sm font-semibold transition xl:block ${on ? 'opacity-100' : 'opacity-50 group-hover:opacity-100'}`}*/}
                        {/*>*/}
                        {/*  {item.name}*/}
                        {/*</span>*/}
                      </button>
                    </li>
                  );
                })
              : !error &&
                Array.from({ length: PRODUCT_LIMIT }).map((_, i) => (
                  <li key={i} aria-hidden>
                    <div className="size-11 animate-pulse rounded-full bg-[var(--ds-chaff)]/60 sm:size-12" />
                  </li>
                ))}
          </ol>
        </div>
      </div>

      {/* Ticker */}
      <div className="overflow-hidden bg-[var(--primaryColor)] py-3.5 text-white">
        <div className="hero-ticker flex w-max gap-10 whitespace-nowrap">
          {[...t.ticker, ...t.ticker].map((f, i) => (
            <span
              key={i}
              className="flex items-center gap-10 text-sm font-medium"
            >
              {f}
              <span aria-hidden className="text-[var(--secondaryColor)]">
                ✦
              </span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
