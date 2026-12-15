import { useEffect, useState } from 'react';
import { FaPlus } from 'react-icons/fa6';
import { FiMinus } from 'react-icons/fi';
import useCartStore from '../../store/useCartStore.js';
import useProductStore from '../../store/useProductStore.js';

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

// Checkout's order review: prints every product with all of its variants
// and the quantity already in the cart. Changing a quantity syncs to the
// cart automatically (add / update / remove), so the order can be adjusted
// here without visiting the product page.
const CheckoutAllProducts = () => {
  const { cart, addToCart, updateQuantity, removeFromCart } = useCartStore();
  const homeProducts = useProductStore((state) => state.homeProducts);
  const loading = useProductStore((state) => state.homeProductsLoading);
  const fetchHomeProducts = useProductStore((state) => state.fetchHomeProducts);
  const [quantities, setQuantities] = useState({});

  useEffect(() => {
    fetchHomeProducts();
  }, [fetchHomeProducts]);

  const products = Array.isArray(homeProducts)
    ? homeProducts
    : Object.values(homeProducts || {}).flat();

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

  if (!products.length) {
    if (!loading) return null;
    return (
      <section aria-label="All products">
        <h2 className="border-l-4 primaryBorderColor primaryTextColor mb-6 pl-2 text-lg font-semibold">
          All Products
        </h2>
        <div className="space-y-2" aria-hidden="true">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-lg bg-gray-100"
            />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section aria-label="All products">
      <h2 className="border-l-4 primaryBorderColor primaryTextColor mb-2 pl-2 text-lg font-semibold">
        All Products
      </h2>
      <p className="mb-4 text-sm text-gray-500">
        Quantities save to your cart automatically — no need to visit the
        product page.
      </p>

      <div className="space-y-5">
        {products.map((product) => {
          const variants =
            product.variants?.length > 0 ? product.variants : [null];

          return (
            <div key={product._id || product.slug || product.name}>
              <h3 className="font-semibold text-gray-900">{product.name}</h3>

              <ul className="mt-2 space-y-2">
                {variants.map((variant, index) => {
                  const key = `${product._id || product.slug}-${variant?._id || 'default'}-${index}`;
                  const label = getVariantLabel(variant);
                  const { price, sale, hasDiscount } = getVariantPricing(
                    product,
                    variant,
                  );
                  const priceRow = hasDiscount ? (
                    <p className="text-sm">
                      <span className="font-bold text-[var(--ds-green-ink)]">
                        Tk. {formatPrice(sale)}
                      </span>{' '}
                      <span className="text-gray-400 line-through">
                        Tk. {formatPrice(price)}
                      </span>
                    </p>
                  ) : (
                    <p className="text-sm font-bold text-[var(--ds-green-ink)]">
                      Tk. {formatPrice(price)}
                    </p>
                  );

                  // Combo products need component selections, which only
                  // the product page can collect — list prices only.
                  if (product.isCombo) {
                    return (
                      <li
                        key={key}
                        className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 p-3"
                      >
                        {label && (
                          <span className="text-sm font-medium text-gray-800">
                            {label}
                          </span>
                        )}
                        {priceRow}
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

                  return (
                    <li
                      key={key}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 p-3"
                    >
                      <div className="min-w-0">
                        {label && (
                          <p className="truncate text-sm font-medium text-gray-800">
                            {label}
                          </p>
                        )}
                        {priceRow}
                      </div>

                      {stockOut ? (
                        <span className="text-sm font-semibold text-[var(--ds-sale)]">
                          Stock Out
                        </span>
                      ) : (
                        <div className="flex items-center gap-2">
                          <div className="flex items-center">
                            <button
                              type="button"
                              className="primaryBgColor accentTextColor cursor-pointer rounded-l px-2 py-2 disabled:cursor-not-allowed disabled:opacity-40"
                              onClick={() =>
                                stepQuantity(product, variant, key, stock, -1)
                              }
                              disabled={quantity <= 0}
                              aria-label={`Decrease quantity for ${label || product.name}`}
                            >
                              <FiMinus />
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
                              aria-label={`Quantity for ${label || product.name}`}
                              className="w-12 bg-gray-200 px-1 py-1 text-center tabular-nums outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                            />
                            <button
                              type="button"
                              className="primaryBgColor accentTextColor cursor-pointer rounded-r px-2 py-2 disabled:cursor-not-allowed disabled:opacity-40"
                              onClick={() =>
                                stepQuantity(product, variant, key, stock, 1)
                              }
                              disabled={
                                Number.isFinite(stock) &&
                                stock > 0 &&
                                quantity >= stock
                              }
                              aria-label={`Increase quantity for ${label || product.name}`}
                            >
                              <FaPlus />
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default CheckoutAllProducts;
