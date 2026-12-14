import FeatureStore from '../../store/FeatureStore';
import ImageComponent from './ImageComponent.jsx';
import Skeleton from 'react-loading-skeleton';

/**
 * Thin trust strip directly under the hero: admin-managed feature icons with
 * short titles, laid out as one calm row.
 */
const Feature = () => {
  const { FeatureStoreList, FeatureStoreListLoading, FeatureStoreListError } =
    FeatureStore();

  if (FeatureStoreListError) {
    return (
      <section aria-label="Our features" className="bg-[var(--ds-husk)] py-5">
        <div className="ds-container">
          <p className="text-center text-sm text-[var(--ds-ink-soft)]">
            {FeatureStoreListError}
          </p>
        </div>
      </section>
    );
  }

  if (FeatureStoreListLoading) {
    return (
      <section aria-label="Our features" className="bg-[var(--ds-husk)] py-5">
        <div className="ds-container">
          <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton circle width={40} height={40} />
                <Skeleton height={14} width="70%" />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (!FeatureStoreList?.length) return null;

  return (
    <section aria-label="Our features" className="bg-[var(--ds-husk)] py-5">
      <div className="ds-container">
        <ul className="grid list-none grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
          {FeatureStoreList.map((feature) => (
            <li key={feature._id} className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="grid size-10 shrink-0 place-items-center rounded-full border border-[var(--ds-chaff)] bg-white"
              >
                <ImageComponent
                  imageName={feature.imgSrc}
                  altName={feature.title}
                  className="size-5 object-contain"
                  skeletonHeight={20}
                />
              </span>
              <span className="text-sm font-medium leading-snug text-[var(--primaryColor)]">
                {feature.title}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default Feature;
