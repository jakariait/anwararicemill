import React, { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useNavigate } from 'react-router-dom';
import useWishlistStore from '../../store/useWishlistStore.js';
import useAuthUserStore from '../../store/AuthUserStore.js';

const WishlistButton = ({ product, size = 24, className = '' }) => {
  const navigate = useNavigate();
  const { user } = useAuthUserStore();
  const {
    wishlist,
    addToWishlist,
    removeFromWishlist,
    initialize,
    initialized,
  } = useWishlistStore();
  const [isInWishlist, setIsInWishlist] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loginDialogOpen, setLoginDialogOpen] = useState(false);

  const productId = product?._id;

  useEffect(() => {
    if (user && !initialized) {
      initialize();
    }
  }, [user, initialized, initialize]);

  useEffect(() => {
    if (wishlist && productId) {
      const inWishlist = wishlist.some(
        (item) => item.product?._id === productId || item.product === productId,
      );
      setIsInWishlist(inWishlist);
    }
  }, [wishlist, productId]);

  const handleWishlistClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      setLoginDialogOpen(true);
      return;
    }

    setLoading(true);

    if (isInWishlist) {
      await removeFromWishlist(productId);
      toast.success('Removed from wishlist!');
    } else {
      await addToWishlist(productId);
      toast.success('Added to wishlist!');
    }

    setLoading(false);
  };

  const handleLogin = () => {
    setLoginDialogOpen(false);
    navigate('/login');
  };

  const handleRegister = () => {
    setLoginDialogOpen(false);
    navigate('/register');
  };

  return (
    <>
      <button
        onClick={handleWishlistClick}
        disabled={loading}
        className={`flex items-center justify-center rounded-full border border-[var(--ds-chaff)] bg-white shadow-sm transition-all duration-200 ${
          isInWishlist
            ? 'text-[var(--ds-sale)]'
            : 'text-[var(--primaryColor)] hover:bg-[var(--ds-husk)] hover:text-[var(--ds-sale)]'
        } ${className}`}
        style={{ width: size + 16, height: size + 16 }}
        aria-label={isInWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
      >
        <Heart
          size={size}
          className={`transition-transform duration-200 ${
            isInWishlist ? 'fill-current' : ''
          }`}
        />
      </button>

      <Dialog
        open={loginDialogOpen}
        onOpenChange={(o) => !o && setLoginDialogOpen(false)}
      >
        <DialogContent className="sm:max-w-sm text-center py-8">
          <Heart
            size={48}
            className="mx-auto mb-4 text-[var(--ds-sale)]"
            fill="currentColor"
          />
          <h2 className="text-xl font-bold mb-2">Save to Wishlist</h2>
          <p className="text-[var(--ds-ink-soft)] mb-2">
            Login to Save Your Favorites
          </p>
          <p className="text-[var(--ds-ink-soft)] text-sm mb-6">
            Create a wishlist to save items you love and access them anytime.
          </p>
          <button
            fullWidth
            onClick={handleLogin}
            className="mb-3 ds-btn ds-btn-primary w-full cursor-pointer"
          >
            Login Now
          </button>
          <p className="text-sm text-[var(--ds-ink-soft)]">
            New here?{' '}
            <span
              onClick={handleRegister}
              className="text-[var(--ds-green-ink)] cursor-pointer hover:underline"
            >
              Create an account
            </span>
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default WishlistButton;
