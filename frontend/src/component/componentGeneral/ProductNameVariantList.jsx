const formatPrice = (price) => {
  if (isNaN(price)) return price;
  return price.toLocaleString();
};

// Label for a single variant, e.g. "1 kg" or "Size: 1 kg / Premium"
const getVariantLabel = (variant) => {
  if (!variant) return '';
  const values = (variant.attributes || [])
    .map((attr) => attr?.value)
    .filter(Boolean);
  if (values.length > 0) return values.join(' / ');
  return variant.size?.name || 'Default';
};

// Price for one variant row; a null variant means the product itself
// (non-variant products fall back to finalPrice/finalDiscount)
const getVariantPricing = (product, variant) => {
  const price = Number(variant ? variant.price : product.finalPrice);
  const sale = Number(variant ? variant.discount : product.finalDiscount);
  return { price, sale, hasDiscount: sale > 0 && sale < price };
};

/**
 * Prints every product with only its name and variants, e.g.:
 *
 *   Miniket Rice
 *     1 kg ........................ Tk. 60
 *     5 kg ........................ Tk. 280 (Tk. 300 struck through)
 *
 * Products without variants show a single price row (or just the name
 * when showPrice is off). Renders nothing when there are no products.
 *
 * Props:
 *   products   - product[]
 *   showPrice  - show each variant's price (default true)
 *   className  - extra classes for the outer list
 */
const ProductNameVariantList = ({
  products = [],
  showPrice = true,
  className = '',
}) => {
  if (!products?.length) return null;

  return (
    <ul className={`space-y-5 ${className}`}>
      {products.map((product) => {
        const variants =
          product.variants?.length > 0 ? product.variants : [null];

        return (
          <li key={product._id || product.slug || product.name}>
            <h3 className="text-base font-bold text-[var(--primaryColor)] sm:text-lg">
              {product.name}
            </h3>

            {(showPrice || product.variants?.length > 0) && (
              <ul className="mt-1.5 space-y-1">
                {variants.map((variant, index) => {
                  const { price, sale, hasDiscount } = getVariantPricing(
                    product,
                    variant,
                  );
                  const label = getVariantLabel(variant);

                  // Non-variant product with prices hidden: nothing to print
                  if (!label && !showPrice) return null;

                  return (
                    <li
                      key={variant?._id || `variant-${index}`}
                      className="flex items-baseline justify-between gap-4 border-b border-dashed border-black/10 pb-1 text-sm sm:text-base"
                    >
                      {label ? (
                        <span className="min-w-0 truncate text-[var(--ds-ink-soft)]">
                          {label}
                        </span>
                      ) : (
                        <span />
                      )}

                      {showPrice &&
                        (hasDiscount ? (
                          <span className="shrink-0">
                            <span className="font-bold text-[var(--ds-green-ink)]">
                              Tk. {formatPrice(sale)}
                            </span>{' '}
                            <span className="text-sm text-[var(--ds-ink-soft)] line-through">
                              Tk. {formatPrice(price)}
                            </span>
                          </span>
                        ) : (
                          <span className="shrink-0 font-bold text-[var(--ds-green-ink)]">
                            Tk. {formatPrice(price)}
                          </span>
                        ))}
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
};

export default ProductNameVariantList;
