import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaPlus } from 'react-icons/fa6';
import { FiMinus } from 'react-icons/fi';
import { motion } from 'framer-motion';
import useCartStore from '../../store/useCartStore.js';
import useProductStore from '../../store/useProductStore.js';
import ImageComponent from './ImageComponent.jsx';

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

// Quick quantity presets for bulk (sack) orders, offered on rows not yet
// in the order so adding 10-20 packs does not mean tapping "+" 20 times.
const BULK_PRESETS = [5, 10, 20];

// Checkout's order review: prints every product with all of its variants
// and the quantity already in the cart. Changing a quantity syncs to the
// cart automatically (add / update / remove), so the order can be adjusted
// here without visiting the product page.
const CheckoutAllProducts = ({ cartTargetRef }) => {
  const { cart, addToCart, updateQuantity, removeFromCart } = useCartStore();
  const homeProducts = useProductStore((state) => state.homeProducts);
  const loading = useProductStore((state) => state.homeProductsLoading);
  const fetchHomeProducts = useProductStore((state) => state.fetchHomeProducts);
  const [quantities, setQuantities] = useState({});
  const [flyToCart, setFlyToCart] = useState(null);

  useEffect(() => {
    fetchHomeProducts();
  }, [fetchHomeProducts]);

  const products = Array.isArray(homeProducts)
    ? homeProducts
    : Object.values(homeProducts || {}).flat();

  const totalPacks = (cart || []).reduce((sum, item) => sum + item.quantity, 0);

  // The direct (non-combo) cart row for this variant, if one exists
  const getCartItem = (product, variant) => {
    const label = getVariantLabel(variant);
    return (cart || []).find(
      (entry) =>
        entry.productId === (product.id || product._id) &&
        !entry.comboKey &&
        (variant
          ? entry.variantId === variant._id || entry.variant === label
          : entry.variantId === 'Default' || entry.variant === 'Default'),
    );
  };

  const clampQuantity = (value, stock) => {
    let next = Math.max(0, value);
    if (Number.isFinite(stock) && stock > 0) next = Math.min(next, stock);
    return next;
  };

  const clearQuantityOverride = (key) => {
    setQuantities((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  // Sync this variant's quantity to the cart immediately: add when new,
  // update when changed, remove when it drops to 0.
  const syncQuantity = async (product, variant, quantity) => {
    const cartItem = getCartItem(product, variant);
    if (!cartItem) {
      if (quantity > 0) await addToCart(product, quantity, variant, null);
    } else if (quantity <= 0) {
      await removeFromCart(
        cartItem.productId,
        cartItem.variant,
        cartItem.comboKey || '',
      );
    } else if (quantity !== cartItem.quantity) {
      await updateQuantity(
        cartItem.productId,
        cartItem.variant,
        quantity,
        cartItem.comboKey || '',
      );
    }
  };

  const stepQuantity = (product, variant, key, stock, delta) => {
    const current =
      quantities[key] ?? getCartItem(product, variant)?.quantity ?? 0;
    clearQuantityOverride(key);
    syncQuantity(product, variant, clampQuantity(current + delta, stock));
  };

  // Set a quantity directly (bulk presets): same sync path as the stepper.
  const setDirectQuantity = (product, variant, key, value, stock) => {
    clearQuantityOverride(key);
    syncQuantity(product, variant, clampQuantity(value, stock));
  };

  const handleQuantityInput = (key, value, stock) => {
    const parsed = parseInt(value, 10);
    if (Number.isNaN(parsed)) return;
    setQuantities((prev) => ({ ...prev, [key]: clampQuantity(parsed, stock) }));
  };

  // Typed quantities commit on blur/Enter, so typing multiple digits does
  // not sync the cart on every keystroke.
  const commitQuantityInput = (product, variant, key, value, stock) => {
    const parsed = parseInt(value, 10);
    const quantity = Number.isNaN(parsed)
      ? (getCartItem(product, variant)?.quantity ?? 0)
      : clampQuantity(parsed, stock);
    clearQuantityOverride(key);
    syncQuantity(product, variant, quantity);
  };

  const sectionHeading = (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2
        id="checkout-products-heading"
        className="text-xl font-bold italic text-[var(--primaryColor)] sm:text-2xl"
      >
        Your rice order
      </h2>
      {totalPacks > 0 && (
        <p className="text-sm text-[var(--ds-ink-soft)]">
          <span className="font-bold tabular-nums text-[var(--ds-green-ink)]">
            {totalPacks}
          </span>{' '}
          {totalPacks === 1 ? 'pack' : 'packs'} selected
        </p>
      )}
    </div>
  );

  if (!products.length) {
    if (!loading) return null;
    return (
      <section
        aria-labelledby="checkout-products-heading"
        className="ds-card p-4 sm:p-6"
      >
        {sectionHeading}
        <p className="mt-1 text-sm text-[var(--ds-ink-soft)]">
          Loading rice packs…
        </p>
        <div className="mt-5 space-y-2" aria-hidden="true">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-14 animate-pulse rounded-xl bg-[var(--ds-husk)]"
            />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="checkout-products-heading"
      className="ds-card p-4 sm:p-6"
    >
      {sectionHeading}
      <p className="mt-1 max-w-xl text-sm leading-relaxed text-[var(--ds-ink-soft)]">
        Adjust quantities here — they save to your order right away. Type a
        number for bulk orders, or use a preset for sacks.
      </p>

      <div className="mt-5 space-y-6">
        {products.map((product) => {
          const variants =
            product.variants?.length > 0 ? product.variants : [null];
          const productPacks = product.isCombo
            ? 0
            : variants.reduce(
                (sum, variant) =>
                  sum + (getCartItem(product, variant)?.quantity ?? 0),
                0,
              );

          return (
            <div key={product._id || product.slug || product.name}>
              <div className="flex items-center gap-3">
                <div className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-[var(--ds-chaff)] bg-[var(--ds-husk)]">
                  <ImageComponent
                    imageName={product.thumbnailImage || product.images?.[0]}
                    altName={product.name}
                    className="h-11 w-11 object-contain p-1"
                    skeletonHeight={44}
                  />
                </div>
                <h3 className="min-w-0 flex-1 text-base font-bold italic leading-snug text-[var(--primaryColor)]">
                  <Link
                    to={`/product/${product.slug}`}
                    className="hover:text-[var(--ds-green-ink)] transition-colors"
                  >
                    {product.name}
                  </Link>
                </h3>
                {productPacks > 0 && (
                  <span className="shrink-0 rounded-full bg-[var(--ds-green-ink)] px-2.5 py-1 text-xs font-semibold tabular-nums text-white">
                    {productPacks} in order
                  </span>
                )}
              </div>

              <ul className="mt-2.5 space-y-2">
                {variants.map((variant, index) => {
                  const key = `${product._id || product.slug}-${variant?._id || 'default'}-${index}`;
                  const label = getVariantLabel(variant);
                  const { price, sale, hasDiscount } = getVariantPricing(
                    product,
                    variant,
                  );
                  const unitPrice = hasDiscount ? sale : price;
                  const discountPct = hasDiscount
                    ? Math.round((1 - sale / price) * 100)
                    : 0;

                  // Combo products need component selections, which only
                  // the product page can collect — list prices only.
                  if (product.isCombo) {
                    return (
                      <li
                        key={key}
                        className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-xl border border-[var(--ds-chaff)] bg-[var(--ds-husk)] px-3 py-2.5"
                      >
                        <span className="text-sm font-medium text-[var(--ds-ink-soft)]">
                          {label || product.name}
                          <span className="block text-xs">
                            Pick the parts of this combo on its product page.
                          </span>
                        </span>
                        <span className="text-sm font-bold tabular-nums text-[var(--primaryColor)]">
                          Tk. {formatPrice(unitPrice)}
                        </span>
                      </li>
                    );
                  }

                  const stock = Number(
                    variant ? variant.stock : product.finalStock,
                  );
                  const stockOut = Number.isFinite(stock) && stock === 0;
                  const cartItem = getCartItem(product, variant);
                  const cartQuantity = cartItem?.quantity ?? 0;
                  const quantity = quantities[key] ?? cartQuantity;
                  const inOrder = quantity > 0;
                  const rowName = label || product.name;

                  return (
                    <li
                      key={key}
                      className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border px-3 py-2.5 transition-colors ${
                        inOrder
                          ? 'border-[var(--secondaryColor)]/50 bg-[var(--ds-paddy-soft)]'
                          : 'border-[var(--ds-chaff)] bg-white'
                      }`}
                    >
                      <div className="min-w-0 flex-1 basis-28">
                        <p className="truncate text-sm font-semibold text-[var(--primaryColor)]">
                          {rowName}
                        </p>
                        <p className="mt-0.5 text-xs tabular-nums text-[var(--ds-ink-soft)]">
                          <span className="font-bold text-[var(--ds-green-ink)]">
                            Tk. {formatPrice(unitPrice)}
                          </span>{' '}
                          per pack
                          {hasDiscount && (
                            <>
                              {' '}
                              <s>Tk. {formatPrice(price)}</s>{' '}
                              <span className="font-semibold text-[var(--ds-sale)]">
                                −{discountPct}%
                              </span>
                            </>
                          )}
                        </p>
                        {inOrder && (
                          <p className="mt-0.5 text-xs font-semibold tabular-nums text-[var(--ds-green-ink)] sm:hidden">
                            Tk. {formatPrice(unitPrice * quantity)} for{' '}
                            {quantity}
                          </p>
                        )}
                      </div>

                      {stockOut ? (
                        <span className="text-sm font-semibold text-[var(--ds-sale)]">
                          Out of stock
                        </span>
                      ) : (
                        <>
                          <div className="inline-flex shrink-0 items-center overflow-hidden rounded-full border border-[var(--ds-chaff)] bg-white">
                            <button
                              type="button"
                              className="grid size-9 place-items-center text-[var(--primaryColor)] transition hover:bg-[var(--ds-husk)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--primaryColor)] disabled:cursor-not-allowed disabled:opacity-40"
                              onClick={() =>
                                stepQuantity(product, variant, key, stock, -1)
                              }
                              disabled={quantity <= 0}
                              aria-label={`Decrease quantity for ${rowName}`}
                            >
                              <FiMinus className="size-4" aria-hidden="true" />
                            </button>
                            <input
                              type="number"
                              min={0}
                              inputMode="numeric"
                              value={quantity}
                              onChange={(e) =>
                                handleQuantityInput(key, e.target.value, stock)
                              }
                              onFocus={(e) => e.target.select()}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  e.currentTarget.blur();
                                }
                              }}
                              onBlur={(e) =>
                                commitQuantityInput(
                                  product,
                                  variant,
                                  key,
                                  e.target.value,
                                  stock,
                                )
                              }
                              aria-label={`Quantity of ${rowName} packs`}
                              className="w-12 bg-transparent px-1 text-center text-sm font-bold tabular-nums text-[var(--primaryColor)] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none sm:w-14"
                            />
                            <button
                              type="button"
                              className="grid size-9 place-items-center text-[var(--primaryColor)] transition hover:bg-[var(--ds-husk)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--primaryColor)] disabled:cursor-not-allowed disabled:opacity-40"
                              onClick={() =>
                                stepQuantity(product, variant, key, stock, 1)
                              }
                              disabled={
                                Number.isFinite(stock) &&
                                stock > 0 &&
                                quantity >= stock
                              }
                              aria-label={`Increase quantity for ${rowName}`}
                            >
                              <FaPlus className="size-3.5" aria-hidden="true" />
                            </button>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {BULK_PRESETS.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                  onClick={(e) => {
                                    const current =
                                      quantities[key] ??
                                      getCartItem(product, variant)?.quantity ??
                                      0;
                                    const btnRect =
                                      e.currentTarget.getBoundingClientRect();
                                    let toX = 0;
                                    let toY = 0;
                                    if (cartTargetRef.current) {
                                      const cartRect =
                                        cartTargetRef.current.getBoundingClientRect();
                                      toX =
                                        cartRect.left +
                                        cartRect.width / 2 -
                                        (btnRect.left + btnRect.width / 2);
                                      toY =
                                        cartRect.top +
                                        cartRect.height / 2 -
                                        (btnRect.top + btnRect.height / 2);
                                    }
                                    setFlyToCart({
                                      fromX: btnRect.left,
                                      fromY: btnRect.top,
                                      toX,
                                      toY,
                                      label: `+${preset}`,
                                    });
                                    setDirectQuantity(
                                      product,
                                      variant,
                                      key,
                                      current + preset,
                                      stock,
                                    );
                                    setTimeout(
                                      () => setFlyToCart(null),
                                      700,
                                    );
                                  }}
                                aria-label={`Add ${preset} packs of ${rowName}`}
                                className="rounded-full border border-[var(--secondaryColor)]/40 bg-white px-2.5 py-1.5 text-xs font-semibold tabular-nums text-[var(--ds-green-ink)] transition hover:bg-[var(--secondaryColor)] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primaryColor)]"
                              >
                                +{preset}
                              </button>
                            ))}
                            <p className="hidden w-28 shrink-0 text-right sm:block ml-2">
                              <span className="block text-xs text-[var(--ds-ink-soft)]">
                                Total
                              </span>
                              <span className="text-sm font-bold tabular-nums text-[var(--primaryColor)]">
                                Tk. {formatPrice(unitPrice * quantity)}
                              </span>
                            </p>
                          </div>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>

      {flyToCart && (
        <motion.div
          initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
          animate={{
            x: flyToCart.toX,
            y: flyToCart.toY,
            scale: 0,
            opacity: 0,
          }}
          transition={{ duration: 0.6, ease: 'easeInOut' }}
          className="fixed z-50 pointer-events-none rounded-full bg-[var(--ds-green-ink)] text-white text-[10px] font-bold px-2 py-1 shadow-lg"
          style={{
            left: flyToCart.fromX,
            top: flyToCart.fromY,
          }}
        >
          {flyToCart.label}
        </motion.div>
      )}
    </section>
  );
};

export default CheckoutAllProducts;
