import { useEffect, useState } from 'react';
import axios from 'axios';
import { BadgeCheck, Award } from 'lucide-react';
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

const isValid = (validTill) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return validTill && new Date(validTill) >= today;
};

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
        if (!cancelled) {
          setCertificates(res.data.data || []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCertificates([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [apiUrl]);

  // Only currently valid certificates are shown on the storefront
  const validCertificates = certificates.filter((c) => isValid(c.validTill));

  if (!loading && validCertificates.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="certificate-heading"
      className="brandGradientBg py-8 sm:py-12"
    >
      <div className="xl:container xl:mx-auto px-3 sm:px-4">
        <div className="mb-5 text-center sm:mb-8">
          <h2
            id="certificate-heading"
            className="text-lg font-bold text-stone-900 sm:text-2xl"
          >
            Our Certifications
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Certifications held by our mill, valid till the dates shown
          </p>
        </div>

        {loading ? (
          <div className="grid list-none grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                aria-hidden
                className="animate-pulse rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
              >
                <div className="aspect-[4/3] w-full rounded bg-stone-100" />
                <div className="mx-auto mt-3 h-4 w-2/3 rounded bg-stone-100" />
                <div className="mx-auto mt-2 h-3 w-1/2 rounded bg-stone-100" />
              </div>
            ))}
          </div>
        ) : (
          <ul className="grid list-none grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {validCertificates.map((certificate) => (
              <li
                key={certificate._id || certificate.name}
                className="flex flex-col items-center overflow-hidden rounded-md border border-stone-200 bg-white text-center shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => setSelected(certificate)}
                  aria-label={`View ${certificate.name}`}
                  className="block  w-full cursor-pointer overflow-hidden"
                >
                  <ImageComponent
                    imageName={certificate.image}
                    altName={certificate.name}
                    className="h-full w-full object-contain p-2"
                    skeletonHeight={180}
                  />
                </button>
                <div className="px-4 py-3">
                  <p className="text-sm font-semibold leading-snug text-stone-900 sm:text-base">
                    {certificate.name}
                  </p>
                  <p className="mt-1 flex items-center justify-center gap-1 text-xs leading-snug text-stone-600 sm:text-sm">
                    <BadgeCheck
                      className="primaryTextColor size-4 shrink-0"
                      aria-hidden="true"
                    />
                    Valid till: {formatValidTill(certificate.validTill)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Lightbox for the full certificate image */}
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Award className="primaryTextColor size-5" aria-hidden="true" />
              {selected?.name}
            </DialogTitle>
            <DialogDescription>
              Valid till: {formatValidTill(selected?.validTill)}
            </DialogDescription>
          </DialogHeader>
          {selected?.image && (
            <img
              src={`${imageBaseUrl}/${selected.image}`}
              alt={selected.name}
              className="max-h-[75vh] w-full rounded-md object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default Certificate;
