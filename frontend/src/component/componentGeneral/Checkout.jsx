import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { Banknote, Loader2 } from 'lucide-react';
import { Snackbar } from '@/components/ui/snackbar';
import { Alert } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';

// Stores
import useCartStore from '../../store/useCartStore.js';
import useAuthUserStore from '../../store/AuthUserStore.js';

// Custom Components
import AddressForm from './AddressForm.jsx';
import CheckoutAllProducts from './CheckoutAllProducts.jsx';
import RewardPoints from './RewardPoints.jsx';
import OrderSummary from './OrderSummary.jsx';
import CheckoutHeader from './CheckoutHeader.jsx';
import AbandonedCartTracker from './AbandonedCartTracker.jsx';

const Checkout = () => {
  const apiUrl = import.meta.env.VITE_API_URL;
  const navigate = useNavigate();

  // Store values
  const { cart, clearCart } = useCartStore();
  const { user } = useAuthUserStore();

  // Reward
  const [rewardPointsUsed, setRewardPointsUsed] = useState(0);

  // Shipping state (no picker UI — default option is auto-selected below)
  const [selectedShipping, setSelectedShipping] = useState({
    name: '',
    value: 0,
  });

  // Payment method (no picker UI — always cash on delivery)
  const paymentMethod = 'cash_on_delivery';

  // Free Delivery
  const [freeDelivery, setFreeDelivery] = useState(null);

  // Vat Percentage
  const [vatPercentage, setVatPercentage] = useState(null);

  // Shipping Details Handler
  const addressRef = useRef(null);
  const [addressData, setAddressData] = useState({});
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [isProcessingOrder, setIsProcessingOrder] = useState(false);

  // Handle data received from AddressForm
  const handleAddressChange = (data) => {
    setAddressData(data);
  };

  const handleRewardPointsChange = (value) => {
    setRewardPointsUsed(value);
  };

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success', // "success" | "error"
  });

  const showSnackbar = (message, severity = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  // Fetch free delivery threshold
  useEffect(() => {
    const fetchAmount = async () => {
      try {
        const res = await axios.get(`${apiUrl}/getFreeDeliveryAmount`);
        if (res.data?.success) {
          setFreeDelivery(res.data?.data?.value);
        }
      } catch (err) {
        console.error('Failed to fetch free delivery amount', err);
      }
    };

    fetchAmount();
  }, []);

  // Price Calculations
  const totalAmount = cart.reduce((total, item) => {
    const price =
      item.discountPrice > 0 ? item.discountPrice : item.originalPrice;
    return total + price * item.quantity;
  }, 0);

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Approx. total rice weight from pack labels like "25 kg" (bulk orders);
  // stays 0 when no pack label carries a kg size.
  const totalWeightKg = cart.reduce((sum, item) => {
    const match = String(item.variant || '').match(/(\d+(?:\.\d+)?)\s*kg/i);
    return match ? sum + parseFloat(match[1]) * item.quantity : sum;
  }, 0);

  const formattedTotalAmount = (amount) => Number(amount).toLocaleString();

  // No shipping charge on this checkout: keep the default (first) shipping
  // option's id (the backend requires one on every order) but force the
  // charge to 0 — the order payload also sends noShippingCharge so the
  // backend stores a 0 delivery charge.
  useEffect(() => {
    const fetchDefaultShipping = async () => {
      try {
        const res = await axios.get(`${apiUrl}/getAllShipping`);
        const options = res.data?.data || [];
        if (options.length > 0) {
          setSelectedShipping({
            name: 'Free Shipping',
            value: 0,
            id: options[0]?._id,
          });
        }
      } catch (err) {
        console.error('Failed to fetch shipping options', err);
      }
    };

    fetchDefaultShipping();
  }, [apiUrl]);

  // Calculate total amount after reward points discount
  const amountAfterDiscounts = totalAmount - rewardPointsUsed;

  // --- VAT Calculation (e.g., 5%) ---
  const vatAmount = (amountAfterDiscounts * vatPercentage) / 100;

  useEffect(() => {
    const fetchVatAmount = async () => {
      try {
        const res = await axios.get(`${apiUrl}/getVatPercentage`);
        if (res.data?.success) {
          setVatPercentage(res.data?.data?.value);
        }
      } catch (err) {
        console.error('Failed to fetch VAT Percentage', err);
      }
    };

    fetchVatAmount();
  }, []);

  // Data Layer for Initiat Checkout

  useEffect(() => {
    if (cart.length > 0) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: 'begin_checkout',
        ecommerce: {
          currency: 'BDT',
          value: totalAmount,
          items: cart.map((item) => ({
            item_name: item.name,
            item_id: item.contentId,
            price:
              item.discountPrice > 0 ? item.discountPrice : item.originalPrice,
            quantity: item.quantity,
            item_variant: item.variantId || 'Default',
          })),
        },
      });
    }
  }, [cart, totalAmount]);

  // Block render until VAT and free-delivery config resolve so totals are
  // never shown as zero, but show a loader instead of a blank page.
  if (vatPercentage === null || freeDelivery === null) {
    return (
      <section className="brandGradientBg">
        <div className="ds-container flex min-h-[60vh] flex-col items-center justify-center py-10">
          <Skeleton className="mx-auto mb-4 h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
      </section>
    );
  }

  // --- Grand Total ---
  const grandTotal = amountAfterDiscounts + vatAmount;

  const handleOrderSubmit = async (e) => {
    e.preventDefault();
    setIsProcessingOrder(true); // Disable button immediately

    // Focus the first incomplete delivery field (name / phone / address)
    // instead of only reporting the problem in a toast.
    if (addressRef.current && !addressRef.current.validate()) {
      showSnackbar('Please check your delivery details.', 'error');
      setIsProcessingOrder(false);
      return;
    }

    const orderPayload = {
      shippingInfo: {
        fullName: addressData.fullName,
        mobileNo: addressData.phone,
        address: addressData.address,
      },
      shippingId: selectedShipping.id,
      noShippingCharge: true,
      items: cart.map((item) => {
        const baseItem = {
          productId: item.productId,
          quantity: item.quantity,
        };
        if (item.variantId && item.variantId !== 'Default') {
          baseItem.variantId = item.variantId;
        }
        if (item.comboSelections?.length > 0) {
          baseItem.comboKey = item.comboKey || '';
          baseItem.comboSelections = item.comboSelections;
        }
        return baseItem;
      }),
      promoCode: null,
      paymentMethod,
    };

    if (user?._id) {
      orderPayload.userId = user._id;
    }

    // ---- Validate required fields and report exactly what is missing ----
    const missing = [];
    if (!addressData.fullName) missing.push('Full name is required');
    if (!addressData.phone) missing.push('Phone number is required');
    else if (
      addressData.phone.length !== 11 ||
      !addressData.phone.startsWith('01')
    ) {
      missing.push('Phone number must be 11 digits starting with 01');
    }
    if (!addressData.address) missing.push('Address is required');
    if (!selectedShipping.id) missing.push('Shipping method is required');
    if (cart.length === 0) missing.push('Cart is empty');
    if (!paymentMethod) missing.push('Payment method is required');

    if (missing.length > 0) {
      showSnackbar(missing[0] + '.', 'error');
      setIsProcessingOrder(false);
      return;
    }

    // // ---- Handle bKash Checkout ----
    if (paymentMethod === 'bkash') {
      try {
        const createRes = await axios.post(`${apiUrl}/bkashcreate`, {
          amount: grandTotal.toFixed(2), // round to 2 decimal places
          payerReference: user?.phone || 'guestUser',
          callbackURL: `${window.location.origin}/bkash-callback`,
        });

        if (createRes.data && createRes.data.bkashURL) {
          const bkashURL = createRes.data.bkashURL;
          const allowedDomain = 'bkash.com';
          try {
            const url = new URL(bkashURL);
            if (!url.hostname.includes(allowedDomain)) {
              showSnackbar('Invalid bKash payment URL', 'error');
              setIsProcessingOrder(false);
              return;
            }
          } catch {
            showSnackbar('Invalid bKash payment URL', 'error');
            setIsProcessingOrder(false);
            return;
          }
          const sanitizedPayload = {
            ...orderPayload,
            shippingInfo: {
              fullName: orderPayload.shippingInfo?.fullName || '',
              mobileNo: orderPayload.shippingInfo?.mobileNo || '',
              address: orderPayload.shippingInfo?.address || '',
            },
          };
          sessionStorage.setItem(
            'bkash_order_payload',
            JSON.stringify(sanitizedPayload),
          );
          window.location.href = bkashURL;
          return;
        } else {
          showSnackbar('Failed to initiate bKash payment', 'error');
        }
      } catch (err) {
        console.error(err);
        showSnackbar('bKash payment initialization failed', 'error');
      } finally {
        setIsProcessingOrder(false); // Re-enable button
      }
      return;
    }

    // ---- Normal COD Flow ----

    try {
      const res = await axios.post(`${apiUrl}/orders`, orderPayload);

      if (res.data.success) {
        setOrderPlaced(true);

        clearCart();
        showSnackbar('Order placed successfully!', 'success');

        setTimeout(() => {
          navigate(`/thank-you/${res.data?.order?.orderNo}`);
        }, 300); // delay by 300ms
      } else {
        showSnackbar(res.data.message || 'Failed to place order.', 'error');
      }
    } catch (err) {
      showSnackbar(
        err.response?.data?.message ||
          'Something went wrong. Please try again later.',
        'error',
      );
    } finally {
      setIsProcessingOrder(false); // Re-enable button
    }
  };

  const cartIsEmpty = cart.length === 0;
  const canPlaceOrder = !isProcessingOrder && !cartIsEmpty;
  const placeOrderLabel = isProcessingOrder ? (
    <>
      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      Placing your order…
    </>
  ) : (
    <>Place order · Tk. {formattedTotalAmount(grandTotal)}</>
  );

  return (
    <section className="brandGradientBg pb-32 lg:pb-12">
      <div className="ds-container py-6 sm:py-10">
        <CheckoutHeader user={user} />
        <form onSubmit={handleOrderSubmit}>
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6">
            {/* Main column: products first, then delivery address */}
            <div className="min-w-0 space-y-5">
              <CheckoutAllProducts />
              <AddressForm
                ref={addressRef}
                user={user}
                onAddressChange={handleAddressChange}
              />
            </div>

            {/* Compact summary column, sticky on desktop */}
            <aside
              className="space-y-4 lg:sticky lg:top-24"
              aria-label="Place your order"
            >
              {user && (
                <RewardPoints
                  availablePoints={user.rewardPoints}
                  points={rewardPointsUsed}
                  onPointsChange={handleRewardPointsChange}
                />
              )}

              <OrderSummary
                totalItems={totalItems}
                totalAmount={totalAmount}
                rewardPointsUsed={rewardPointsUsed}
                grandTotal={grandTotal}
                formattedTotalAmount={formattedTotalAmount}
                showRewardPoints={!!user}
                vatAmount={vatAmount}
                vatPercentage={vatPercentage}
                totalWeightKg={totalWeightKg}
              />

              <button
                type="submit"
                className={`ds-btn ds-btn-primary w-full px-4 py-3 text-base ${
                  canPlaceOrder
                    ? 'cursor-pointer'
                    : 'cursor-not-allowed opacity-50'
                }`}
                disabled={!canPlaceOrder}
                aria-disabled={!canPlaceOrder}
              >
                {placeOrderLabel}
              </button>

              <p className="flex items-start justify-center gap-1.5 px-2 text-center text-xs leading-relaxed text-[var(--ds-ink-soft)]">
                <Banknote
                  className="mt-0.5 size-4 shrink-0 text-[var(--secondaryColor)]"
                  aria-hidden="true"
                />
                Cash on delivery — pay when your rice arrives. Truck fare is by
                agreement.
              </p>

              {cartIsEmpty && (
                <p className="rounded-xl border border-dashed border-[var(--ds-chaff)] bg-white/70 px-4 py-3 text-center text-sm text-[var(--ds-ink-soft)]">
                  Add at least one pack above to place your order.{' '}
                  <Link
                    to="/shop"
                    className="font-semibold text-[var(--ds-green-ink)] underline underline-offset-2 transition hover:text-[var(--primaryColor)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primaryColor)]"
                  >
                    Browse rice
                  </Link>
                </p>
              )}

              <p className="text-center text-sm">
                <Link
                  to="/shop"
                  className="font-medium text-[var(--ds-ink-soft)] underline decoration-[var(--ds-chaff)] underline-offset-4 transition hover:text-[var(--primaryColor)] hover:decoration-[var(--primaryColor)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primaryColor)]"
                >
                  Continue shopping
                </Link>
              </p>
            </aside>
          </div>

          {/* Mobile: total + place-order stay reachable while scrolling
              the long product list. Hidden on lg via the sidebar above. */}
          <div
            className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--ds-chaff)] bg-white/95 backdrop-blur lg:hidden"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            <div className="mx-auto flex w-full max-w-2xl items-center gap-3 px-4 py-3">
              <div className="min-w-0 shrink-0">
                <p className="text-xs text-[var(--ds-ink-soft)]">Grand total</p>
                <p className="truncate text-base font-bold tabular-nums text-[var(--primaryColor)]">
                  Tk. {formattedTotalAmount(grandTotal)}
                </p>
              </div>
              <button
                type="submit"
                className={`ds-btn ds-btn-primary flex-1 px-4 py-3 text-base ${
                  canPlaceOrder
                    ? 'cursor-pointer'
                    : 'cursor-not-allowed opacity-50'
                }`}
                disabled={!canPlaceOrder}
                aria-disabled={!canPlaceOrder}
              >
                {placeOrderLabel}
              </button>
            </div>
          </div>
        </form>
      </div>
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
      <AbandonedCartTracker
        addressData={addressData}
        cart={cart}
        totalAmount={grandTotal} // Use grandTotal here
        user={user}
        apiUrl={apiUrl}
        orderPlaced={orderPlaced} // Pass orderPlaced
      />
    </section>
  );
};

export default Checkout;
