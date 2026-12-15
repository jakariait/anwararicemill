import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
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
      <div className="xl:container xl:mx-auto p-4 flex min-h-[60vh] flex-col items-center justify-center">
        <Skeleton className="w-48 h-8 mx-auto mb-4" />
        <Skeleton className="w-64 h-4" />
      </div>
    );
  }

  // --- Grand Total ---
  const grandTotal = amountAfterDiscounts + vatAmount;

  const handleOrderSubmit = async (e) => {
    e.preventDefault();
    setIsProcessingOrder(true); // Disable button immediately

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

  return (
    <div className="xl:container xl:mx-auto p-4">
      <CheckoutHeader user={user} />
      <form onSubmit={handleOrderSubmit}>
        <div className="grid gap-12 md:grid-cols-2">
          {/* Left Column - Address */}
          <div className="space-y-8">
            {/* Address Option */}
            <AddressForm user={user} onAddressChange={handleAddressChange} />
          </div>

          {/* Right Column - All Products (order review) */}
          <div className="space-y-8">
            <CheckoutAllProducts />

            {/* Reward Points */}
            {user && (
              <RewardPoints
                availablePoints={user.rewardPoints}
                points={rewardPointsUsed}
                onPointsChange={handleRewardPointsChange}
              />
            )}

            {/* Final Order Summary */}
            <OrderSummary
              totalItems={totalItems}
              totalAmount={totalAmount}
              rewardPointsUsed={rewardPointsUsed}
              grandTotal={grandTotal}
              formattedTotalAmount={formattedTotalAmount}
              showRewardPoints={!!user}
              vatAmount={vatAmount}
              vatPercentage={vatPercentage}
            />
            <button
              className={`primaryBgColor accentTextColor px-4 py-2 w-full rounded-lg ${
                isProcessingOrder || cart.length === 0
                  ? 'opacity-50 cursor-not-allowed'
                  : 'cursor-pointer'
              }`}
              disabled={isProcessingOrder || cart.length === 0}
            >
              {paymentMethod === 'cash_on_delivery'
                ? 'Place Order (Cash on Delivery)'
                : 'Process to Payment (bKash)'}
            </button>
          </div>
        </div>
      </form>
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
    </div>
  );
};

export default Checkout;
