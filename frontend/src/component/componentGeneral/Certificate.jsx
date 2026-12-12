import { useEffect, useState } from 'react';
import axios from 'axios';
import { BadgeCheck, Award, ZoomIn, ExternalLink, Clock } from 'lucide-react';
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
      className="relative overflow-hidden py-12 sm:py-16"
      style={{
        background:
          'radial-gradient(50% 60% at 50% 0%, #f7fbef 0%, transparent 70%), linear-gradient(180deg, #eef6e0 0%, #e3f0cf 100%)',
      }}
    >
      <style>{`
        @keyframes certIn { from { opacity: 0; transform: translateY(20px) scale(.97); } to { opacity: 1; transform: none; } }
        .cert-in { animation: certIn .55s cubic-bezier(.2,.8,.2,1) both; }
        @media (prefers-reduced-motion: reduce) { .cert-in { animation: none; } }
      `}</style>

      <div className="px-3 sm:px-4 xl:container xl:mx-auto">
        {/* Heading */}
        <div className="mb-8 text-center sm:mb-12">
          <div className="mb-3 flex items-center justify-center gap-3 text-[#8a6c1f]">
            <span className="h-px w-10 bg-[#b8963e]/60" />
            <Award className="size-5" aria-hidden="true" />
            <span className="h-px w-10 bg-[#b8963e]/60" />
          </div>
          <h2
            id="certificate-heading"
            className="text-2xl font-bold text-[#12301d] sm:text-4xl"
          >
            Our Certifications
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#12301d]/70 sm:text-base">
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
                className="animate-pulse rounded-3xl border border-white/70 bg-white/50 p-3"
              >
                <div className="aspect-[4/3] w-full rounded-2xl bg-white/80" />
                <div className="mx-auto mt-4 h-4 w-2/3 rounded-full bg-white/80" />
                <div className="mx-auto mt-2 h-6 w-1/2 rounded-full bg-white/80" />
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
                  <div className="flex h-full flex-col rounded-md border border-white/80 bg-white/60 p-2.5 shadow-sm backdrop-blur transition duration-300 group-hover:-translate-y-1.5 group-hover:border-[#b8963e]/50 group-hover:bg-white group-hover:shadow-xl sm:p-3">
                    <button
                      type="button"
                      onClick={() => setSelected(certificate)}
                      aria-label={`View ${certificate.name}`}
                      className="relative block w-full cursor-zoom-in overflow-hidden  bg-[#f6f1e1] ring-1 ring-[#b8963e]/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12301d]"
                    >
                      <ImageComponent
                        imageName={certificate.image}
                        altName={certificate.name}
                        className="h-full w-full object-contain "
                        skeletonHeight={180}
                      />
                      <span
                        aria-hidden="true"
                        className="absolute left-2 top-2 grid size-7 place-items-center rounded-full bg-[#b8963e] text-white shadow-md"
                      >
                        <BadgeCheck className="size-4" />
                      </span>
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 grid place-items-center bg-[#12301d]/0 opacity-0 transition duration-300 group-hover:bg-[#12301d]/30 group-hover:opacity-100"
                      >
                        <span className="grid size-11 place-items-center rounded-full bg-white/90 text-[#12301d]">
                          <ZoomIn className="size-5" />
                        </span>
                      </span>
                    </button>

                    <div className="flex flex-1 flex-col items-center px-1.5 pb-2 pt-3 text-center">
                      <p className="text-sm font-semibold leading-snug text-[#12301d] sm:text-base">
                        {certificate.name}
                      </p>
                      <p
                        className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium sm:text-[13px] ${
                          soon
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-[#d7efc0] text-[#1f4d2b]'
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
        <DialogContent className="overflow-hidden rounded-md border-[#b8963e]/30 bg-[#f7fbef] sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#12301d]">
              <span className="grid size-8 place-items-center rounded-full bg-[#b8963e] text-white">
                <Award className="size-4" aria-hidden="true" />
              </span>
              {selected?.name}
            </DialogTitle>
            <DialogDescription className="flex items-center gap-1.5 text-[#12301d]/70">
              <BadgeCheck
                className="size-4 text-[#8a6c1f]"
                aria-hidden="true"
              />
              Valid till {formatValidTill(selected?.validTill)}
            </DialogDescription>
          </DialogHeader>
          {selected?.image && (
            <>
              <div className="rounded-2xl bg-white p-2 ring-1 ring-[#b8963e]/20">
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
