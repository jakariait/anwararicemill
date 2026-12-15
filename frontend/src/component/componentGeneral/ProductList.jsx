import { useState } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Link } from 'react-router-dom';
import { FaEye } from 'react-icons/fa';
import { FaPlus } from 'react-icons/fa6';
import { FiMinus } from 'react-icons/fi';
import { ArrowUpRight, Package } from 'lucide-react';
import { toast } from 'sonner';
import useCartStore from '../../store/useCartStore.js';
import ProductGallery from './ProductGallery.jsx';
import ProductAddToCart from './ProductAddToCart.jsx';
import BuyNowButton from './BuyNowButton.jsx';
import ImageComponent from './ImageComponent.jsx';
import WishlistButton from './WishlistButton.jsx';

// Soft card tints, cycled by position so neighbouring cards differ
const CARD_TINTS = ['bg-[#e6dfcc]', 'bg-[#dee3d4]', 'bg-[#e4dbd0]'];

const formatPrice = (price) => {
  if (isNaN(price)) return price;
  return price.toLocaleString();
};

const calculateDiscountPercentage = (before, after) => {
  if (!before || !after || before <= after) return 0;
  return Math.ceil(((before - after) / before) * 100);
};

// Variant 1 drives the card price, same as before
const getPricing = (product) => {
  const v = product.variants?.length > 0 ? product.variants[0] : null;
  const price = Number(v ? v.price : product.finalPrice);
  const sale = Number(v ? v.discount : product.finalDiscount);
  return { price, sale, hasDiscount: sale > 0 };
};

// Pack sizes shown on the card, e.g. "1 kg, 5 kg, 25 kg, 50 kg"
const getVariantLabel = (product) => {
  const values = (product.variants || []).flatMap(
    (variant) => variant.attributes?.map((attr) => attr?.value) || [],
  );
  return [...new Set(values.filter(Boolean))].join(', ');
};

// Label for a single variant row, e.g. "1 kg" or "Size: 1 kg / Premium"
const getSingleVariantLabel = (variant) => {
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

// Every variant as its own row: label + price, a quantity selector, and an
// Add to Cart button for that variant. Controlled by the showVariant* props
// forwarded from ProductList/HomePageProducts.
const VariantPriceQuantityList = ({
  product,
  showVariantPrice = true,
  showVariantQuantity = true,
  showVariantAddToCart = true,
}) => {
  const { addToCart } = useCartStore();
  const [quantities, setQuantities] = useState({});

  // Combo products need component selections, which only the quick view /
  // product page (ComboProductSelector) can collect — never add directly.
  if (product.isCombo) return null;

  const variants = product.variants?.length > 0 ? product.variants : [null];

  const changeQuantity = (key, delta, stock) => {
    setQuantities((prev) => {
      let next = (prev[key] ?? 1) + delta;
      if (next < 1) next = 1;
      if (Number.isFinite(stock) && stock > 0 && next > stock) next = stock;
      return { ...prev, [key]: next };
    });
  };

  const handleQuantityInput = (key, value, stock) => {
    const parsed = parseInt(value, 10);
    if (Number.isNaN(parsed)) return;
    let next = Math.max(1, parsed);
    if (Number.isFinite(stock) && stock > 0) next = Math.min(next, stock);
    setQuantities((prev) => ({ ...prev, [key]: next }));
  };

  const handleAddToCart = async (variant, key, label) => {
    const quantity = quantities[key] ?? 1;
    await addToCart(product, quantity, variant, null);
    setQuantities((prev) => ({ ...prev, [key]: 1 }));
    toast.success(
      `${quantity} × ${product.name}${label ? ` (${label})` : ''} added to cart`,
    );
  };

  return (
    <ul
      className="mx-2 mb-3 mt-1 space-y-2"
      aria-label={`${product.name} variants`}
    >
      {variants.map((variant, index) => {
        const key = variant?._id || `default-${index}`;
        const label = getSingleVariantLabel(variant);
        const { price, sale, hasDiscount } = getVariantPricing(
          product,
          variant,
        );
        const stock = Number(variant ? variant.stock : product.finalStock);
        const stockOut = Number.isFinite(stock) && stock === 0;
        const quantity = quantities[key] ?? 1;
        const atStockLimit =
          Number.isFinite(stock) && stock > 0 && quantity >= stock;
        const rowName = label || product.name;

        return (
          <li key={key} className="rounded-lg bg-white/70 p-2.5 shadow-sm ">
            <div className="flex items-start justify-between gap-2">
              <span className="min-w-0 truncate text-xs font-semibold text-[var(--primaryColor)] sm:text-sm">
                {label || product.name}
              </span>
              {showVariantPrice &&
                (hasDiscount ? (
                  <span className="shrink-0 text-right">
                    <span className="block text-xs font-bold text-[var(--ds-green-ink)] sm:text-sm">
                      Tk. {formatPrice(sale)}
                    </span>
                    <span className="block text-[11px] text-[var(--ds-ink-soft)] line-through">
                      Tk. {formatPrice(price)}
                    </span>
                  </span>
                ) : (
                  <span className="shrink-0 text-xs font-bold text-[var(--ds-green-ink)] sm:text-sm">
                    Tk. {formatPrice(price)}
                  </span>
                ))}
            </div>

            {stockOut ? (
              <p className="mt-1.5 text-xs font-semibold text-[var(--ds-sale)]">
                Stock Out
              </p>
            ) : (
              (showVariantQuantity || showVariantAddToCart) && (
                <div className="mt-2 flex items-center gap-2">
                  {showVariantQuantity && (
                    <div className="inline-flex shrink-0 items-center overflow-hidden rounded-full border border-[var(--ds-chaff)] bg-white">
                      <button
                        type="button"
                        onClick={() => changeQuantity(key, -1, stock)}
                        disabled={quantity <= 1}
                        aria-label={`Decrease quantity for ${rowName}`}
                        className="grid size-7 place-items-center text-[var(--primaryColor)] transition hover:bg-[var(--ds-husk)] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <FiMinus className="size-3.5" aria-hidden="true" />
                      </button>
                      <input
                        type="number"
                        min={1}
                        inputMode="numeric"
                        value={quantity}
                        onChange={(e) =>
                          handleQuantityInput(key, e.target.value, stock)
                        }
                        onFocus={(e) => e.target.select()}
                        aria-label={`Quantity for ${rowName}`}
                        className="w-10 bg-transparent px-1 text-center text-sm font-semibold tabular-nums text-[var(--primaryColor)] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                      />
                      <button
                        type="button"
                        onClick={() => changeQuantity(key, 1, stock)}
                        disabled={atStockLimit}
                        aria-label={`Increase quantity for ${rowName}`}
                        className="grid size-7 place-items-center text-[var(--primaryColor)] transition hover:bg-[var(--ds-husk)] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <FaPlus className="size-3" aria-hidden="true" />
                      </button>
                    </div>
                  )}

                  {showVariantAddToCart && (
                    <button
                      type="button"
                      onClick={() => handleAddToCart(variant, key, label)}
                      aria-label={`Add ${rowName} to cart`}
                      className="flex-1 rounded-full bg-[var(--primaryColor)] px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primaryColor)] sm:text-sm"
                    >
                      Add to Cart
                    </button>
                  )}
                </div>
              )
            )}
          </li>
        );
      })}
    </ul>
  );
};

const ProductList = ({
  products,
  showPrice = false,
  showBuyNow = false,
  showEyeIcon = true,
  showWishlistButton = true,
  showVariants = false,
  showVariantPrice = true,
  showVariantQuantity = true,
  showVariantAddToCart = true,
}) => {
  const [selectedProduct, setSelectedProduct] = useState(null);
  const handleOpen = (product) => setSelectedProduct(product);
  const handleClose = () => setSelectedProduct(null);

  if (products.length === 0) {
    return (
      <p className="rounded-2xl border border-[var(--ds-chaff)] bg-white px-4 py-10 text-center text-sm text-[var(--ds-ink-soft)]">
        No products found. Please check back later!
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product, index) => {
        const { price, sale, hasDiscount } = getPricing(product);
        // Variant rows replace the footer size label (they show it per row)
        const showVariantList = showVariants && !product.isCombo;
        const variantLabel = showVariantList ? '' : getVariantLabel(product);
        // Nothing to show at the bottom (no price, no size label) -> no footer
        const hasFooterContent = showPrice || Boolean(variantLabel);
        const productUrl = `/product/${product.slug}`;

        return (
          <article
            key={product._id || product.slug}
            className={`group relative flex h-full flex-col rounded-md border border-black/5 pt-3 sm:pt-5 ${CARD_TINTS[index % CARD_TINTS.length]}`}
          >
            {/* Top row: category pill + quick actions */}
            <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex items-start justify-between gap-2 sm:inset-x-5 sm:top-5">
              {product.category?.name ? (
                <Link
                  to={`/shop?category=${encodeURIComponent(product.category.name)}`}
                  className="pointer-events-auto max-w-[60%] truncate rounded-full bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-[var(--primaryColor)] shadow-sm transition hover:bg-[var(--ds-husk)] sm:px-4 sm:py-2 sm:text-xs"
                >
                  {product.category.name}
                </Link>
              ) : (
                <span />
              )}

              {(showEyeIcon || showWishlistButton) && (
                <div className="pointer-events-auto flex gap-1.5">
                  {showWishlistButton && (
                    <WishlistButton product={product} size={16} />
                  )}
                  {showEyeIcon && (
                    <button
                      type="button"
                      onClick={() => handleOpen(product)}
                      className="grid size-8 place-items-center rounded-full bg-white text-[var(--primaryColor)] shadow-sm transition hover:bg-[var(--ds-husk)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primaryColor)]"
                      aria-label={`Quick view ${product.name}`}
                    >
                      <FaEye className="size-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Pack image: shown whole, never cropped */}
            <Link
              to={productUrl}
              className="relative mt-10 block sm:mt-12"
              aria-label={product.name}
            >
              <div className="flex aspect-square items-center justify-center ">
                <ImageComponent
                  imageName={product.thumbnailImage}
                  className="max-h-full max-w-full object-contain  "
                  altName={product.name}
                  skeletonHeight={250}
                />
              </div>

              {showPrice && hasDiscount && (
                <span className="absolute bottom-1 left-1 rounded-full bg-[var(--ds-sale)] px-2.5 py-1 text-xs font-semibold text-white">
                  -
                  {calculateDiscountPercentage(getPricing(product).price, sale)}
                  %
                </span>
              )}

              <span
                aria-hidden="true"
                className="absolute bottom-2 right-2 grid size-9 place-items-center rounded-full bg-white/80 text-[var(--primaryColor)] shadow-sm transition hover:bg-[var(--primaryColor)] hover:text-white sm:bottom-3 sm:right-3 sm:size-10"
              >
                <ArrowUpRight className="size-4 sm:size-5" />
              </span>
            </Link>

            {/* Details */}
            <div className="mt-3 flex flex-1 flex-col sm:mt-4">
              <Link
                to={productUrl}
                className="line-clamp-2 px-2 py-4 text-base font-extrabold leading-snug tracking-tight text-[var(--primaryColor)] hover:text-[var(--ds-green-ink)] sm:text-xl"
              >
                {product.name}
              </Link>

              {showBuyNow && (
                <div className="pt-3">
                  <BuyNowButton product={product} isAddToCart={false} />
                </div>
              )}

              {showVariantList && (
                <VariantPriceQuantityList
                  product={product}
                  showVariantPrice={showVariantPrice}
                  showVariantQuantity={showVariantQuantity}
                  showVariantAddToCart={showVariantAddToCart}
                />
              )}

              {/* Footer: price (or sizes) — omitted when there's nothing in it */}
              {hasFooterContent && (
                <div className="mt-auto px-4 py-2 flex items-center border-t border-dashed border-black/15 pt-3 sm:pt-4">
                  <div className="min-w-0">
                    {showPrice ? (
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        {hasDiscount && (
                          <span className="text-base font-bold text-[var(--ds-green-ink)] sm:text-lg">
                            Tk. {formatPrice(sale)}
                          </span>
                        )}
                        <span
                          className={
                            hasDiscount
                              ? 'text-sm text-[var(--ds-ink-soft)] line-through'
                              : 'text-base font-bold text-[var(--ds-green-ink)] sm:text-lg'
                          }
                        >
                          Tk. {formatPrice(price)}
                        </span>
                      </div>
                    ) : (
                      variantLabel && (
                        <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--ds-ink-soft)] sm:text-sm">
                          <Package
                            className="size-4 shrink-0 text-[var(--secondaryColor)]"
                            aria-hidden="true"
                          />
                          <span className="truncate">{variantLabel}</span>
                        </span>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          </article>
        );
      })}

      {/* Quick View Modal */}
      {selectedProduct && (
        <Dialog
          open={Boolean(selectedProduct)}
          onOpenChange={(open) => !open && handleClose()}
        >
          <DialogContent className="sm:max-w-4xl w-[calc(100%-1.5rem)] p-3 sm:p-6 max-h-[95vh] overflow-y-auto scrollbar-hide">
            <div className="flex flex-col md:grid md:grid-cols-2 gap-2 sm:gap-4">
              <ProductGallery
                images={selectedProduct.images}
                discount={calculateDiscountPercentage(
                  selectedProduct.finalPrice,
                  selectedProduct.finalDiscount,
                )}
                zoom={false}
              />
              <div>
                <ProductAddToCart
                  product={selectedProduct}
                  onAddToCart={handleClose}
                />
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default ProductList;
