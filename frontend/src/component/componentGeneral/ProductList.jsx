import { useState } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Link } from 'react-router-dom';
import { FaEye } from 'react-icons/fa';
import ProductGallery from './ProductGallery.jsx';
import ProductAddToCart from './ProductAddToCart.jsx';
import BuyNowButton from './BuyNowButton.jsx';
import ImageComponent from './ImageComponent.jsx';
import WishlistButton from './WishlistButton.jsx';

// Memoize the formatted price function
const formatPrice = (price) => {
  if (isNaN(price)) return price;
  return price.toLocaleString();
};

const ProductList = ({ products }) => {
  const [selectedProduct, setSelectedProduct] = useState(null);
  const handleOpen = (product) => {
    setSelectedProduct(product);
  };

  const handleClose = () => {
    setSelectedProduct(null);
  };
  const calculateDiscountPercentage = (
    priceBeforeDiscount,
    priceAfterDiscount,
  ) => {
    if (
      !priceBeforeDiscount ||
      !priceAfterDiscount ||
      priceBeforeDiscount <= priceAfterDiscount
    )
      return 0;
    const discountAmount = priceBeforeDiscount - priceAfterDiscount;
    return Math.ceil((discountAmount / priceBeforeDiscount) * 100);
  };
  return (
    <div>
      {products.length === 0 ? (
        <p className="rounded-2xl border border-[var(--ds-chaff)] bg-white px-4 py-10 text-center text-sm text-[var(--ds-ink-soft)]">
          No products found. Please check back later!
        </p>
      ) : (
        <div
          className={
            'grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4'
          }
        >
          {/*Product Display Section*/}
          {products.map((product) => (
            <div
              key={product._id || product.slug}
              className="ds-card ds-card-hover group relative flex h-full flex-col overflow-hidden"
            >
              <Link
                to={`/product/${product.slug}`}
                className="relative block overflow-hidden"
              >
                <ImageComponent
                  imageName={product.thumbnailImage}
                  className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105"
                  altName={product.name}
                  skeletonHeight={250}
                />

                {/* Discount Percentage */}
                {(product.variants?.length > 0
                  ? product.variants[0].discount > 0
                  : product.finalDiscount > 0) && (
                  <span className="absolute left-3 top-3 z-10 rounded-full bg-[var(--ds-sale)] px-2.5 py-1 text-xs font-semibold text-white">
                    -
                    {calculateDiscountPercentage(
                      product.variants?.length > 0
                        ? product.variants[0].price
                        : product.finalPrice,
                      product.variants?.length > 0
                        ? product.variants[0].discount
                        : product.finalDiscount,
                    )}
                    %
                  </span>
                )}
              </Link>

              {/* Quick actions */}
              <div className="absolute right-2.5 top-2.5 z-10 flex gap-1.5">
                <WishlistButton product={product} size={16} />
                <button
                  type="button"
                  onClick={() => handleOpen(product)}
                  className="grid size-8 place-items-center rounded-full border border-[var(--ds-chaff)] bg-white text-[var(--primaryColor)] shadow-sm transition hover:bg-[var(--ds-husk)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primaryColor)]"
                  aria-label={`Quick view ${product.name}`}
                >
                  <FaEye className="size-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-1 flex-col gap-1.5 p-3 sm:p-4">
                <Link
                  to={`/product/${product.slug}`}
                  className="line-clamp-2 text-sm font-semibold leading-snug text-[var(--primaryColor)] hover:text-[var(--ds-green-ink)] sm:text-base"
                >
                  {product.name}
                </Link>

                <div className="mt-auto flex flex-wrap items-baseline gap-x-2 gap-y-0.5 pt-1">
                  {/*Discount Price*/}
                  {(product.variants?.length > 0
                    ? product.variants[0].discount > 0
                    : product.finalDiscount > 0) && (
                    <span className="text-base font-bold text-[var(--ds-green-ink)] sm:text-lg">
                      Tk.{' '}
                      {formatPrice(
                        Number(
                          product.variants?.length > 0
                            ? product.variants[0].discount
                            : product.finalDiscount,
                        ),
                      )}
                    </span>
                  )}

                  {/*Base Price*/}
                  <span
                    className={`text-sm ${
                      (
                        product.variants?.length > 0
                          ? product.variants[0].discount > 0
                          : product.finalDiscount > 0
                      )
                        ? 'text-[var(--ds-ink-soft)] line-through'
                        : 'font-bold text-[var(--ds-green-ink)] sm:text-base'
                    }`}
                  >
                    Tk.{' '}
                    {formatPrice(
                      Number(
                        product.variants?.length > 0
                          ? product.variants[0].price
                          : product.finalPrice,
                      ),
                    )}
                  </span>
                </div>

                <div className="pt-2">
                  <BuyNowButton product={product} isAddToCart={false} />
                </div>
              </div>
            </div>
          ))}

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
      )}
    </div>
  );
};

export default ProductList;
