import { create } from 'zustand';
import axios from 'axios';
const apiUrl = import.meta.env.VITE_API_URL;

const loadCart = () => {
  const savedCart = localStorage.getItem('cart');
  return savedCart ? JSON.parse(savedCart) : [];
};

const saveCart = (cart) => {
  localStorage.setItem('cart', JSON.stringify(cart));
};

// In-flight guard per cart row key to prevent duplicate rapid requests
// (e.g. double-clicking "Add to Cart").
const inFlightCart = new Map();
const cartFlightKey = (productId, variant, comboKey) =>
  `${productId}|${variant}|${comboKey || ''}`;

const useCartStore = create((set, get) => ({
  cart: loadCart(),

  loadCartFromBackend: async (token) => {
    try {
      const res = await axios.get(`${apiUrl}/getCart`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const serverCartItems = res.data?.cart?.items.map((item) => ({
        productId: item.productId,
        contentId: item.contentId,
        name: item.name,
        originalPrice: item.originalPrice,
        discountPrice: item.discountPrice,
        variant: item.variant || 'Default',
        quantity: item.quantity,
        thumbnail: item.thumbnail,
        slug: item.slug,
        variantId: item.variantId || 'Default',
        freeShipping: item.freeShipping,
        comboKey: item.comboKey || '',
        comboSelections: item.comboSelections || [],
      }));

      saveCart(serverCartItems);
      set({ cart: serverCartItems });
    } catch (error) {
      console.error('Error loading cart from backend:', error);
    }
  },

  addToCart: async (
    product,
    quantity,
    selectedVariant,
    comboSelections = null,
  ) => {
    const mainVariant = selectedVariant?.attributes
      ? selectedVariant.attributes.map((attr) => `${attr.value}`).join(' / ')
      : '';
    const comboVariantLabel =
      Array.isArray(comboSelections) && comboSelections.length > 0
        ? comboSelections
            .map(
              (s) =>
                `${s.name} (${s.variant || 'Default'}) x${s.quantity || 1}`,
            )
            .join(', ')
        : '';
    const variant =
      [mainVariant, comboVariantLabel].filter(Boolean).join(' | ') || 'Default';
    const variantId = selectedVariant?._id || 'Default';
    const comboKey =
      Array.isArray(comboSelections) && comboSelections.length > 0
        ? comboSelections
            .map(
              (s) =>
                `${s.productId}:${s.variantId || 'Default'}:${s.quantity || 1}`,
            )
            .sort()
            .join('|')
        : '';
    const comboItems = Array.isArray(comboSelections) ? comboSelections : [];
    const token = localStorage.getItem('user_token');
    const flightKey = cartFlightKey(product.id, variant, comboKey);

    // Dedupe rapid duplicate requests for the same cart row.
    if (inFlightCart.get(flightKey)) return;
    inFlightCart.set(flightKey, true);

    // Capture previous state so we can roll back if the backend rejects it.
    const previous = get().cart;

    set((state) => {
      const existingIndex = state.cart.findIndex(
        (item) =>
          item.productId === product.id &&
          item.variant === variant &&
          (item.comboKey || '') === comboKey,
      );

      let updatedCart = [...state.cart];

      const finalDiscount =
        selectedVariant?.discount > 0
          ? selectedVariant.discount
          : product?.finalDiscount > 0
            ? product.finalDiscount
            : 0;

      if (existingIndex !== -1) {
        updatedCart[existingIndex].quantity += quantity;
        if (updatedCart[existingIndex].quantity > 5) {
          updatedCart[existingIndex].quantity = 5;
        }
      } else {
        updatedCart.push({
          productId: product.id,
          contentId: product.productId,
          name: product.name,
          originalPrice: selectedVariant?.price ?? product.finalPrice,
          discountPrice: finalDiscount,
          variant,
          quantity,
          thumbnail: product.thumbnailImage,
          variantId,
          slug: product.slug,
          freeShipping: product.freeShipping,
          comboKey,
          comboSelections: comboItems,
        });
      }

      saveCart(updatedCart);
      return { cart: updatedCart };
    });

    if (token) {
      try {
        const finalDiscount =
          selectedVariant?.discount > 0
            ? selectedVariant.discount
            : product?.finalDiscount > 0
              ? product.finalDiscount
              : 0;

        await axios.post(
          `${apiUrl}/addToCart`,
          {
            productId: product.id,
            contentId: product.productId,
            name: product.name,
            originalPrice: selectedVariant?.price ?? product.finalPrice,
            discountPrice: finalDiscount,
            variant,
            quantity,
            thumbnail: product.thumbnailImage,
            slug: product.slug,
            variantId,
            freeShipping: product.freeShipping,
            comboKey,
            comboSelections: comboItems,
          },
          { headers: { Authorization: `Bearer ${token}` } },
        );
      } catch (error) {
        // Roll back the optimistic local update so the cart never shows an
        // item the server did not accept.
        set({ cart: previous });
        saveCart(previous);
        console.error('Error adding item to DB cart:', error);
      }
    }

    inFlightCart.delete(flightKey);
  },

  updateQuantity: async (productId, variant, quantity, comboKey = '') => {
    const newQuantity = Math.min(quantity, 5);
    const token = localStorage.getItem('user_token');
    const flightKey = cartFlightKey(productId, variant, comboKey);

    if (inFlightCart.get(flightKey)) return;
    inFlightCart.set(flightKey, true);

    const previous = get().cart;

    set((state) => {
      const updatedCart = state.cart.map((item) =>
        item.productId === productId &&
          item.variant === variant &&
          (item.comboKey || '') === comboKey
          ? { ...item, quantity: newQuantity }
          : item,
      );
      saveCart(updatedCart);
      return { cart: updatedCart };
    });

    if (!token) {
      inFlightCart.delete(flightKey);
      return;
    }

    try {
      await axios.patch(
        `${apiUrl}/updateCartItem`,
        { productId, variant, quantity: newQuantity },
        { headers: { Authorization: `Bearer ${token}` } },
      );
    } catch (error) {
      set({ cart: previous });
      saveCart(previous);
      console.error('Error updating quantity in DB:', error);
    } finally {
      inFlightCart.delete(flightKey);
    }
  },

  removeFromCart: async (productId, variant, comboKey = '') => {
    const flightKey = cartFlightKey(productId, variant, comboKey);
    const token = localStorage.getItem('user_token');

    if (inFlightCart.get(flightKey)) return;
    inFlightCart.set(flightKey, true);

    const previous = get().cart;

    set((state) => {
      const updatedCart = state.cart.filter(
        (item) =>
          !(
            item.productId === productId &&
            item.variant === variant &&
            (item.comboKey || '') === comboKey
          ),
      );
      saveCart(updatedCart);
      return { cart: updatedCart };
    });

    if (token) {
      try {
        await axios.delete(`${apiUrl}/removeCartItem`, {
          headers: { Authorization: `Bearer ${token}` },
          data: { productId, variant },
        });
      } catch (error) {
        set({ cart: previous });
        saveCart(previous);
        console.error('Error removing cart item from DB:', error);
      }
    }

    inFlightCart.delete(flightKey);
  },

  clearCart: async () => {
    const flightKey = cartFlightKey('__clear__', '', '');
    const token = localStorage.getItem('user_token');

    if (inFlightCart.get(flightKey)) return;
    inFlightCart.set(flightKey, true);

    const previous = get().cart;

    set(() => {
      saveCart([]);
      return { cart: [] };
    });

    if (token) {
      try {
        await axios.delete(`${apiUrl}/clearCart`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch (error) {
        set({ cart: previous });
        saveCart(previous);
        console.error('Error clearing cart in DB:', error);
      }
    }

    inFlightCart.delete(flightKey);
  },

  syncCartToDB: async (token) => {
    const localCart = get().cart;

    try {
      for (const item of localCart) {
        await axios.post(
          `/api/addToCart`,
          {
            productId: item.productId,
            contentId: item.contentId, // ✅ added here
            name: item.name,
            originalPrice: item.originalPrice,
            discountPrice: item.discountPrice,
            variant: item.variant,
            quantity: item.quantity,
            thumbnail: item.thumbnail,
            slug: item.slug,
            variantId: item.variantId,
            freeShipping: item.freeShipping,
            comboKey: item.comboKey || '',
            comboSelections: item.comboSelections || [],
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );
      }

      const res = await axios.get(`/api/getCart`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const serverCartItems = res.data?.cart?.items.map((item) => ({
        productId: item.product._id,
        contentId: item.contentId, // ✅ added here
        name: item.name,
        originalPrice: item.originalPrice,
        discountPrice: item.discountPrice,
        variant: item.variant,
        quantity: item.quantity,
        thumbnail: item.thumbnail,
        slug: item.product?.slug,
        variantId: item.variantId,
        freeShipping: item.freeShipping,
      }));

      saveCart(serverCartItems);
      set({ cart: serverCartItems });
    } catch (error) {
      console.error('Error syncing entire cart to DB:', error);
    }
  },
}));

export default useCartStore;
