import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react';
import Skeleton from 'react-loading-skeleton';
import GeneralInfoStore from '../../store/GeneralInfoStore.js';
import useProductStore from '../../store/useProductStore.js';
import ImageComponent from './ImageComponent.jsx';
import FOOTER_BG from '../../assets/mill-front (1).webp';

/* ------------------------------------------------------------------ */
/*  Content — edit these (or move them into GeneralInfoStore)          */
/* ------------------------------------------------------------------ */

const hero = {
  eyebrow: 'সেরা মানের চাল',
  before: 'মান, ঐতিহ্য ও ',
  highlight: 'আস্থার',
  after: ' মেলবন্ধন।',
  cta: { to: '/contact-us', label: 'অর্ডার করুন' },
};

const navLinks = [
  { to: '/', label: 'হোম' },
  { to: '/about', label: 'আমাদের সম্পর্কে' },
  { to: '/shop', label: 'আমাদের পণ্য' },
  { to: '/production', label: 'উৎপাদন' },
  { to: '/gallery', label: 'গ্যালারি' },
  { to: '/contact-us', label: 'যোগাযোগ' },
];

/* ------------------------------------------------------------------ */

const gold =
  'text-[color-mix(in_srgb,var(--secondaryColor,#c9a84c)_85%,white)]';

const ColumnTitle = ({ children }) => (
  <h2 className={`mb-6 text-sm font-semibold ${gold}`}>{children}</h2>
);

const FooterLinks = ({ links }) => (
  <ul className="space-y-4 text-[15px] text-white/70">
    {links.map((link) => (
      <li key={link.to}>
        <Link to={link.to} className="transition-colors hover:text-white">
          {link.label}
        </Link>
      </li>
    ))}
  </ul>
);

const Shell = ({ children }) => (
  <footer className="relative isolate overflow-hidden bg-[var(--primaryColor,#2c4430)] text-white">
    {/* factory photo + green wash */}
    <div
      aria-hidden="true"
      className="absolute inset-0 -z-20 bg-cover bg-center"
      style={{ backgroundImage: `url("${FOOTER_BG}")` }}
    />
    <div
      aria-hidden="true"
      className="absolute inset-0 -z-10 bg-gradient-to-b from-[var(--primaryColor,#2c4430)]/55 via-[var(--primaryColor,#2c4430)]/80 to-[var(--primaryColor,#2c4430)]/95"
    />
    {children}
  </footer>
);

const Footer = () => {
  const { GeneralInfoList, GeneralInfoListLoading, GeneralInfoListError } =
    GeneralInfoStore();
  const homeProducts = useProductStore((state) => state.homeProducts);
  const fetchHomeProducts = useProductStore(
    (state) => state.fetchHomeProducts,
  );

  useEffect(() => {
    fetchHomeProducts();
  }, [fetchHomeProducts]);

  if (GeneralInfoListError) {
    return (
      <Shell>
        <div className="ds-container py-16 text-center">
          <p className="text-sm text-white/70">
            Something went wrong! Please try again later.
          </p>
        </div>
      </Shell>
    );
  }

  if (GeneralInfoListLoading) {
    return (
      <Shell>
        <div className="ds-container py-16">
          <Skeleton height={56} width="55%" />
          <div className="mt-16 grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <Skeleton height={140} width={140} borderRadius={24} />
              <Skeleton height={12} width="80%" className="mt-6" />
            </div>
            <div className="lg:col-span-2">
              <Skeleton count={5} height={12} className="mb-4" />
            </div>
            <div className="lg:col-span-2">
              <Skeleton count={5} height={12} className="mb-4" />
            </div>
            <div className="lg:col-span-4">
              <Skeleton count={3} height={12} className="mb-4" />
            </div>
          </div>
        </div>
      </Shell>
    );
  }

  const info = GeneralInfoList || {};
  const phones = (
    Array.isArray(info.PhoneNumber) ? info.PhoneNumber : [info.PhoneNumber]
  ).filter(Boolean);
  const emails = (
    Array.isArray(info.CompanyEmail) ? info.CompanyEmail : [info.CompanyEmail]
  ).filter(Boolean);
  const address = info.CompanyAddress;
  const company = info.CompanyName;
  const productLinks = homeProducts.slice(0, 6).map((product) => ({
    to: `/product/${product.slug}`,
    label: product.name,
  }));

  return (
    <Shell>
      {/* ---------- Hero strip ---------- */}
      <div className="ds-container pt-16 lg:pt-24">
        <div className="flex flex-col gap-8 pb-12 lg:flex-row lg:items-end lg:justify-between lg:pb-14">
          <div>
            <p className="mb-3 text-lg italic text-white/70">{hero.eyebrow}</p>
            <h2 className="max-w-3xl text-4xl font-bold italic leading-[1.35] text-white sm:text-5xl lg:text-6xl">
              {hero.before}
              <span className={gold}>{hero.highlight}</span>
              {hero.after}
            </h2>
          </div>

          <Link
            to={hero.cta.to}
            className="group inline-flex w-fit items-center gap-4 rounded-full bg-[var(--secondaryColor,#c9a84c)] py-2 pl-7 pr-2 text-base font-semibold text-[#1d2b1f] shadow-[0_10px_30px_-8px_rgba(201,168,76,0.55)] transition-transform hover:-translate-y-0.5"
          >
            {hero.cta.label}
            <span className="grid h-11 w-11 place-items-center rounded-full bg-black/10 transition-colors group-hover:bg-black/20">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </Link>
        </div>

        <div className="h-px w-full bg-white/15" />
      </div>

      {/* ---------- Main columns ---------- */}
      <div className="ds-container grid gap-12 py-14 lg:grid-cols-12 lg:gap-8 lg:py-16">
        {/* Brand */}
        <div className="lg:col-span-4">
          <Link
            to="/"
            aria-label="Home"
            className="inline-grid h-36 w-36 place-items-center overflow-hidden rounded-3xl bg-[#f6f8f1] p-4 shadow-[0_20px_40px_-12px_rgba(0,0,0,0.5)]"
          >
            {info.PrimaryLogo ? (
              <ImageComponent
                imageName={info.PrimaryLogo}
                altName={company}
                className="h-full w-full object-contain"
                skeletonHeight={112}
              />
            ) : (
              <span className="text-xl font-bold text-[#1d2b1f]">
                {company}
              </span>
            )}
          </Link>

          <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-white/70">
            {info.ShortDescription}
          </p>
        </div>

        {/* Navigation */}
        <nav aria-label="Navigation" className="lg:col-span-2 lg:col-start-5">
          <ColumnTitle>নেভিগেশন</ColumnTitle>
          <FooterLinks links={navLinks} />
        </nav>

        {/* Products */}
        <nav aria-label="Products" className="lg:col-span-2">
          <ColumnTitle>পণ্য</ColumnTitle>
          <FooterLinks
            links={
              productLinks.length > 0
                ? productLinks
                : [{ to: '/shop', label: 'সব পণ্য' }]
            }
          />
        </nav>

        {/* Contact */}
        <div className="lg:col-span-4">
          <ColumnTitle>যোগাযোগ</ColumnTitle>
          <ul className="space-y-4 text-[15px] text-white/70">
            {phones.map((phone, index) => (
              <li key={`${phone}-${index}`} className="flex items-start gap-3">
                <Phone className={`mt-0.5 h-5 w-5 shrink-0 ${gold}`} />
                <a
                  href={`tel:${String(phone).replace(/[^+\d]/g, '')}`}
                  className="hover:text-white"
                >
                  {phone}
                </a>
              </li>
            ))}
            {address && (
              <li className="flex items-start gap-3">
                <MapPin className={`mt-0.5 h-5 w-5 shrink-0 ${gold}`} />
                <span>{address}</span>
              </li>
            )}
            {emails.map((email, index) => (
              <li key={`${email}-${index}`} className="flex items-start gap-3">
                <Mail className={`mt-0.5 h-5 w-5 shrink-0 ${gold}`} />
                <a
                  href={`mailto:${email}`}
                  className="break-all hover:text-white"
                >
                  {email}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ---------- Watermark + legal ---------- */}
      <div className="relative">
        <p
          aria-hidden="true"
          className="pointer-events-none select-none whitespace-nowrap text-center font-bold leading-none text-white/[0.07] text-[28vw] lg:text-[22vw]"
          style={{
            WebkitMaskImage:
              'linear-gradient(to bottom, #000 40%, transparent 100%)',
            maskImage: 'linear-gradient(to bottom, #000 40%, transparent 100%)',
          }}
        >
          {info.WatermarkText || company}
        </p>

        <div className="absolute inset-x-0 bottom-0 border-t border-white/10 bg-[var(--primaryColor,#2c4430)]/80 backdrop-blur-sm">
          <div className="ds-container flex flex-col items-center justify-between gap-2 py-4 text-center text-xs text-white/70 sm:flex-row sm:text-left sm:text-sm">
            <p>
              © {new Date().getFullYear()} {company}. All Rights Reserved.
            </p>
            <p>
              Design and Developed by{' '}
              <a
                href="https://www.digiwebdigital.com/"
                className={`font-medium underline-offset-4 transition-colors hover:text-white hover:underline ${gold}`}
              >
                DigiWeb
              </a>
            </p>
          </div>
        </div>
      </div>
    </Shell>
  );
};

export default Footer;
