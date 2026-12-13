import { Sparkles, Cog, Layers } from 'lucide-react';
import GeneralInfoStore from '../../store/GeneralInfoStore';
import ImageComponent from './ImageComponent.jsx';

/* ---------- Edit content here ---------- */
const BRAND = 'অনোয়ারা';

const chips = [
  'নিজস্ব মিলে প্রক্রিয়াজাত',
  '২৫ কেজির বস্তা',
  'খুচরা ও পাইকারি',
];

const reasons = [
  {
    num: '৪৮',
    title: '৪৮ টন দৈনিক উৎপাদন',
    text: 'স্থির ও নির্ভরযোগ্য সরবরাহের জন্য প্রতিদিন ৪৮ টন প্রক্রিয়াজাতকরণ সক্ষমতা।',
  },
  {
    icon: Sparkles,
    title: 'প্রিমিয়াম মানের চাল',
    text: 'প্রতিটি ব্যাচ একটিই লক্ষ্যে — সেরা মানের চাল।',
  },
  {
    icon: Cog,
    title: 'আধুনিক প্রক্রিয়াজাতকরণ',
    text: 'স্বয়ংক্রিয় প্রক্রিয়া প্রতিটি ধাপকে রাখে দক্ষ, পরিচ্ছন্ন ও সামঞ্জস্যপূর্ণ।',
  },
  {
    icon: Layers,
    title: 'পাঁচটি জাত',
    text: 'কাটারি, নাজির, মিনিকেট, ২৯ ও ২৮ — পাঁচটি জাত, একটিই মান।',
  },
];

const WhyAnowara = () => {
  const { GeneralInfoList } = GeneralInfoStore();
  const primaryLogo = GeneralInfoList?.PrimaryLogo;
  const companyName = GeneralInfoList?.CompanyName || BRAND;

  return (
    <section
      aria-labelledby="why-anowara-heading"
      className="brandGradientBg py-10 sm:py-14"
    >
      <style>{`
        @keyframes whyIn { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
        @keyframes whyOrbit { to { transform: rotate(360deg); } }
        .why-in { animation: whyIn .55s cubic-bezier(.2,.8,.2,1) both; }
        .why-orbit { animation: whyOrbit 28s linear infinite; transform-origin: center; }
        @media (prefers-reduced-motion: reduce) { .why-in, .why-orbit { animation: none; } }
      `}</style>

      <div className="px-3 sm:px-4 xl:container xl:mx-auto">
        {/* Trademark card */}
        <div className="why-in relative grid items-center gap-10 overflow-hidden rounded-[36px] border border-white/70 bg-gradient-to-br from-white/95 to-[color-mix(in_srgb,var(--secondaryColor)_18%,white)] p-8 shadow-[0_20px_50px_-30px_rgba(0,0,0,.35)] sm:p-12 lg:grid-cols-[auto_1fr] lg:gap-14">
          {/* Decorative glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-[var(--secondaryColor)]/15 blur-3xl"
          />

          {/* Seal wrapper (extra margin so orbit ring never clips) */}
          <div className="relative mx-auto my-4 w-44 sm:w-56 lg:mx-4">
            {/* Dashed ring + orbiting dot */}
            <div
              aria-hidden="true"
              className="why-orbit absolute inset-[-18px]"
            >
              <span className="absolute inset-0 rounded-full border-2 border-dashed border-[var(--secondaryColor)]/45" />
              <span className="absolute left-1/2 top-0 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--secondaryColor)] shadow-[0_0_12px_var(--secondaryColor)]" />
            </div>

            {/* Seal */}
            <div className="relative flex aspect-square w-full items-center justify-center rounded-full border-[6px] border-[var(--secondaryColor)] bg-gradient-to-b from-white to-[color-mix(in_srgb,var(--secondaryColor)_8%,white)] shadow-[0_0_0_6px_color-mix(in_srgb,var(--secondaryColor)_25%,transparent),0_24px_40px_-24px_rgba(0,0,0,.4)]">
              {/* Inner ring */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-2 rounded-full border border-[var(--secondaryColor)]/30"
              />

              {primaryLogo ? (
                /* Logo slot: flex-centered; forces any wrapper/img inside to fill & center */
                <div
                  className="flex h-full w-full items-center justify-center p-6 sm:p-8
                             [&>*]:flex [&>*]:h-full [&>*]:w-full [&>*]:items-center [&>*]:justify-center
                             [&_img]:mx-auto [&_img]:block [&_img]:h-full [&_img]:w-full [&_img]:object-contain [&_img]:object-center"
                >
                  <ImageComponent
                    imageName={primaryLogo}
                    altName={companyName}
                    className="h-full w-full object-contain object-center"
                    skeletonHeight={110}
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-center">
                  <span
                    className="block text-4xl sm:text-5xl"
                    aria-hidden="true"
                  >
                    🌸
                  </span>
                  <p className="mt-2 text-lg font-bold leading-tight text-[var(--primaryColor)] sm:text-xl">
                    {BRAND}
                  </p>
                  <p className="text-sm font-semibold uppercase tracking-widest text-[var(--secondaryColor)]">
                    anowara
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="relative text-center lg:text-left">
            <p className="flex items-center justify-center gap-3 text-sm font-semibold text-[var(--secondaryColor)] lg:justify-start">
              <span className="h-px w-11 bg-[var(--secondaryColor)]/60" />
              আমাদের ট্রেডমার্ক
            </p>
            <h2
              id="why-anowara-heading"
              className="mt-3 text-3xl font-bold italic leading-tight text-[var(--primaryColor)] sm:text-4xl lg:text-5xl"
            >
              <span className="text-[var(--secondaryColor)]">{BRAND}</span> —
              সেরা চালের পরিচয়
            </h2>
            <p className="mx-auto mt-4 max-w-2xl leading-relaxed text-[var(--primaryColor)]/75 lg:mx-0">
              {BRAND}™ হলো আমাদের নিজস্ব ট্রেডমার্ক। আমাদের মিলে প্রক্রিয়াজাত
              চাল এই নামেই আপনার কাছে পৌঁছায় — প্যাকেটে {BRAND} নাম দেখে চিনে
              নিন।
            </p>
            <ul className="mt-6 flex flex-wrap justify-center gap-2.5 lg:justify-start">
              {chips.map((chip) => (
                <li
                  key={chip}
                  className="rounded-full border border-[var(--primaryColor)]/15 bg-white/90 px-4 py-1.5 text-sm text-[var(--primaryColor)] shadow-sm transition hover:border-[var(--secondaryColor)]/50 hover:shadow"
                >
                  <span
                    className="mr-1.5 font-bold text-[var(--secondaryColor)]"
                    aria-hidden="true"
                  >
                    ✓
                  </span>
                  {chip}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Why grid */}
        <div
          className="why-in mt-12 sm:mt-16"
          style={{ animationDelay: '120ms' }}
        >
          <p className="flex items-center gap-3 text-sm font-semibold text-[var(--secondaryColor)]">
            <span className="h-px w-11 bg-[var(--secondaryColor)]/60" />
            কেন {BRAND}
          </p>
          <h2 className="mt-3 text-3xl font-bold italic text-[var(--primaryColor)] sm:text-4xl">
            যে মানে <span className="text-[var(--secondaryColor)]">আস্থা</span>{' '}
            রাখা যায়
          </h2>

          <ul className="mt-8 grid list-none grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {reasons.map((reason, i) => (
              <li
                key={reason.title}
                className="why-in group rounded-3xl border border-white/70 bg-white/70 p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[var(--secondaryColor)]/40 hover:bg-white hover:shadow-[0_18px_30px_-20px_rgba(0,0,0,.35)]"
                style={{ animationDelay: `${180 + i * 80}ms` }}
              >
                <span
                  className="mb-4 grid size-14 place-items-center rounded-full border border-[var(--secondaryColor)]/60 bg-white text-[var(--secondaryColor)] transition duration-300 group-hover:bg-[var(--secondaryColor)] group-hover:text-white"
                  aria-hidden="true"
                >
                  {reason.num ? (
                    <span className="text-lg font-bold">{reason.num}</span>
                  ) : (
                    <reason.icon className="size-6" />
                  )}
                </span>
                <h3 className="text-lg font-semibold text-[var(--primaryColor)]">
                  {reason.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--primaryColor)]/70">
                  {reason.text}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default WhyAnowara;
