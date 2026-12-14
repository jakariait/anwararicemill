import { useEffect, useState } from 'react';
import axios from 'axios';
import { BadgeCheck, Award, ZoomIn, Clock } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import ImageComponent from './ImageComponent.jsx';

const formatValidTill = (validTill) =>
  validTill
    ? new Date(validTill).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : '—';

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const isValid = (validTill) =>
  Boolean(validTill) && new Date(validTill) >= startOfToday();

const daysLeft = (validTill) =>
  Math.ceil((new Date(validTill) - startOfToday()) / 86400000);

const EXPIRING_SOON_DAYS = 60;

const Certificate = () => {
  const apiUrl = import.meta.env.VITE_API_URL;
  const imageBaseUrl = `${apiUrl.replace('/api', '')}/uploads`;

  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let cancelled = false;
    axios
      .get(`${apiUrl}/certificates`)
      .then((res) => {
        if (!cancelled) setCertificates(res.data.data || []);
      })
      .catch(() => {
        if (!cancelled) setCertificates([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [apiUrl]);

  // Only currently valid certificates are shown on the storefront
  const validCertificates = certificates.filter((c) => isValid(c.validTill));

  if (!loading && validCertificates.length === 0) return null;

  return (
    <section
      aria-labelledby="certificate-heading"
      className="relative overflow-hidden py-10 sm:py-14 bg-[var(--ds-rice)]"
    >
      <style>{`
        @keyframes certIn { from { opacity: 0; transform: translateY(20px) scale(.97); } to { opacity: 1; transform: none; } }
        .cert-in { animation: certIn .55s cubic-bezier(.2,.8,.2,1) both; }
        @media (prefers-reduced-motion: reduce) { .cert-in { animation: none; } }
      `}</style>

      <div className="px-3 sm:px-4 xl:container xl:mx-auto">
        {/* Heading */}
        <div className="mb-8 sm:mb-12 text-center">
          <div className="mb-3 flex items-center justify-center gap-3 text-[var(--secondaryColor)]">
            <span className="h-px w-10 bg-[var(--secondaryColor)]/60" />
            <Award className="size-5" aria-hidden="true" />
            <span className="h-px w-10 bg-[var(--secondaryColor)]/60" />
          </div>
          <h2
            id="certificate-heading"
            className="text-3xl font-bold italic leading-tight text-[var(--primaryColor)] sm:text-4xl"
          >
            Our Certifications
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-[var(--ds-ink-soft)] sm:text-lg">
            Quality and safety approvals held by our mill, each valid till the
            date shown.
          </p>
        </div>

        {loading ? (
          <ul className="grid list-none grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <li
                key={i}
                aria-hidden
                className="animate-pulse rounded-xl border border-[var(--ds-chaff)] bg-[var(--ds-husk)] p-3"
              >
                <div className="aspect-[4/3] w-full rounded-xl bg-[var(--ds-rice)]" />
                <div className="mx-auto mt-4 h-4 w-2/3 rounded-full bg-[var(--ds-rice)]" />
                <div className="mx-auto mt-2 h-6 w-1/2 rounded-full bg-[var(--ds-rice)]" />
              </li>
            ))}
          </ul>
        ) : (
          <ul className="grid list-none grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {validCertificates.map((certificate, i) => {
              const left = daysLeft(certificate.validTill);
              const soon = left <= EXPIRING_SOON_DAYS;
              return (
                <li
                  key={certificate._id || certificate.name}
                  className="cert-in group"
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                  <div className="flex h-full flex-col rounded-xl border border-[var(--ds-chaff)] bg-[var(--ds-rice)] p-2.5 shadow-sm transition duration-300 group-hover:-translate-y-1 group-hover:border-[var(--secondaryColor)]/50 group-hover:shadow-xl sm:p-3">
                    <button
                      type="button"
                      onClick={() => setSelected(certificate)}
                      aria-label={`View ${certificate.name}`}
                      className="relative block w-full cursor-zoom-in overflow-hidden bg-[var(--ds-husk)] ring-1 ring-[var(--ds-chaff)]/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primaryColor)]"
                    >
                      <ImageComponent
                        imageName={certificate.image}
                        altName={certificate.name}
                        className="h-full w-full object-contain"
                        skeletonHeight={180}
                      />
                      <span
                        aria-hidden="true"
                        className="absolute left-2 top-2 grid size-7 place-items-center rounded-full bg-[var(--secondaryColor)] text-white shadow-md"
                      >
                        <BadgeCheck className="size-4" />
                      </span>
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 grid place-items-center bg-[var(--primaryColor)]/0 opacity-0 transition duration-300 group-hover:bg-[var(--primaryColor)]/30 group-hover:opacity-100"
                      >
                        <span className="grid size-11 place-items-center rounded-full bg-[var(--ds-rice)] text-[var(--primaryColor)]">
                          <ZoomIn className="size-5" />
                        </span>
                      </span>
                    </button>

                    <div className="flex flex-1 flex-col items-center px-1.5 pb-2 pt-3 text-center">
                      <p className="text-sm font-semibold leading-snug text-[var(--primaryColor)] sm:text-base">
                        {certificate.name}
                      </p>
                      <p
                        className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium sm:text-[13px] ${
                          soon
                            ? 'bg-[color-mix(in_srgb,var(--ds-jute)_20%,white)] text-[color-mix(in_srgb,var(--ds-jute)_70%,black)]'
                            : 'bg-[color-mix(in_srgb,var(--secondaryColor)_15%,white)] text-[color-mix(in_srgb,var(--secondaryColor)_70%,black)]'
                        }`}
                      >
                        <Clock
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        Valid till {formatValidTill(certificate.validTill)}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Lightbox for the full certificate image */}
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <DialogContent className="overflow-hidden rounded-2xl border-[var(--ds-chaff)]/30 bg-[var(--ds-rice)] sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[var(--primaryColor)]">
              <span className="grid size-8 place-items-center rounded-full bg-[var(--secondaryColor)] text-white">
                <Award className="size-4" aria-hidden="true" />
              </span>
              {selected?.name}
            </DialogTitle>
            <DialogDescription className="flex items-center gap-1.5 text-[var(--ds-ink-soft)]">
              <BadgeCheck
                className="size-4 text-[var(--secondaryColor)]"
                aria-hidden="true"
              />
              Valid till {formatValidTill(selected?.validTill)}
            </DialogDescription>
          </DialogHeader>
          {selected?.image && (
            <>
              <div className="rounded-xl bg-white p-2 ring-1 ring-[var(--ds-chaff)]/50">
                <img
                  src={`${imageBaseUrl}/${selected.image}`}
                  alt={selected.name}
                  className="max-h-[68vh] w-full rounded-xl object-contain"
                />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default Certificate;
