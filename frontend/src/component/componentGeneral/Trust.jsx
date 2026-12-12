import {
  Factory,
  FlaskConical,
  Truck,
  Boxes,
  Package,
  ShieldCheck,
  BadgeCheck,
  Leaf,
  Scale,
} from 'lucide-react';
import TrustStore from '../../store/TrustStore';

// Icon keys stored on each trust badge in the backend
const ICONS = {
  factory: Factory,
  flask: FlaskConical,
  truck: Truck,
  boxes: Boxes,
  package: Package,
  shield: ShieldCheck,
  badge: BadgeCheck,
  leaf: Leaf,
  scale: Scale,
};

// Shown until the admin adds badges in the dashboard (or if the API is down)
const defaultBadges = [
  {
    icon: 'factory',
    title: 'Milled and packed in-house',
    description: 'Every sack carries our batch number',
  },
  {
    icon: 'flask',
    title: 'Moisture tested',
    description: 'Checked before it is sealed',
  },
  {
    icon: 'truck',
    title: 'Delivery across Bangladesh',
    description: 'To your door or your godown',
  },
  {
    icon: 'boxes',
    title: 'Wholesale from 10 sacks',
    description: 'Better price as you order more',
  },
];

const Trust = () => {
  const { TrustStoreList } = TrustStore();
  const badges = TrustStoreList?.length ? TrustStoreList : defaultBadges;

  return (
    <section
      aria-labelledby="trust-heading"
      className="brandGradientBg py-8 sm:py-12"
    >
      <div className="xl:container xl:mx-auto px-3 sm:px-4">
        <h2
          id="trust-heading"
          className="mb-5 text-center text-lg font-bold text-stone-900 sm:mb-8 sm:text-2xl"
        >
          Why buy from our own mill
        </h2>

        <ul className="grid list-none grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {badges.map((badge) => {
            const Icon = ICONS[badge.icon] || BadgeCheck;
            return (
              <li
                key={badge._id || badge.title}
                className="flex flex-col items-center rounded-2xl border border-stone-200 bg-white p-4 text-center shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-6"
              >
                <span className="primaryBgColor accentTextColor flex h-12 w-12 items-center justify-center rounded-full sm:h-14 sm:w-14">
                  <Icon className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-semibold leading-snug text-stone-900 sm:mt-4 sm:text-base">
                  {badge.title}
                </p>
                <p className="mt-1 text-xs leading-snug text-stone-600 sm:text-sm">
                  {badge.description}
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
};

export default Trust;
