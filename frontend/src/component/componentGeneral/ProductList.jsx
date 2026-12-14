import { useState } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Link } from 'react-router-dom';
import { FaEye } from 'react-icons/fa';
import { ArrowUpRight, Package } from 'lucide-react';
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

const ProductList = ({ products, showPrice = false, showBuyNow = false }) => {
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
        const variantLabel = getVariantLabel(product);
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

              <div className="pointer-events-auto flex gap-1.5">
                <WishlistButton product={product} size={16} />
                <button
                  type="button"
                  onClick={() => handleOpen(product)}
                  className="grid size-8 place-items-center rounded-full bg-white text-[var(--primaryColor)] shadow-sm transition hover:bg-[var(--ds-husk)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primaryColor)]"
                  aria-label={`Quick view ${product.name}`}
                >
                  <FaEye className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Pack image: shown whole, never cropped */}
            <Link
              to={productUrl}
              className="relative mt-10 block sm:mt-12"
              aria-label={product.name}
            >
              <div className="flex  items-center justify-center ">
                <ImageComponent
                  imageName={product.thumbnailImage}
                  className="max-h-full max-w-full object-contain drop-shadow-md "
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

              {/* Footer: price (or sizes) + open arrow */}
              <div className="mt-auto px-4 py-2 flex items-center justify-between gap-2 border-t border-dashed border-black/15 pt-3 sm:pt-4">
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

                <Link
                  to={productUrl}
                  aria-label={`View ${product.name}`}
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-white/70 text-[var(--primaryColor)] transition hover:bg-[var(--primaryColor)] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primaryColor)] sm:size-11"
                >
                  <ArrowUpRight className="size-5" aria-hidden="true" />
                </Link>
              </div>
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
