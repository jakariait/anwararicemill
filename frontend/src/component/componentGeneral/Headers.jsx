import { useState, useRef, useEffect, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { FiMenu, FiX, FiPhone, FiChevronDown } from 'react-icons/fi';
import { CiShoppingCart, CiHeart, CiSearch } from 'react-icons/ci';
import { IoPersonOutline } from 'react-icons/io5';
import { IoIosLogOut } from 'react-icons/io';
import Skeleton from 'react-loading-skeleton';

import GeneralInfoStore from '../../store/GeneralInfoStore';
import useCartStore from '../../store/useCartStore';
import useAuthUserStore from '../../store/AuthUserStore';
import useWishlistStore from '../../store/useWishlistStore';

import ImageComponent from './ImageComponent';
import MenuBar from './MenuBar';
import MobileMenu from './MobileMenu';
import Cart from './Cart';
import HeaderSearch from './HeaderSearch.jsx';

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primaryColor)] focus-visible:ring-offset-2';

const Headers = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { GeneralInfoList, GeneralInfoListLoading } = GeneralInfoStore();
  const { cart } = useCartStore();
  const { user, logout } = useAuthUserStore();
  const { wishlist } = useWishlistStore();

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCartMenuOpen, setIsCartMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const accountRef = useRef(null);
  const accountButtonRef = useRef(null);
  const hamburgerRef = useRef(null);
  const mobileCloseRef = useRef(null);
  const cartButtonRef = useRef(null);
  const cartCloseRef = useRef(null);
  const searchButtonRef = useRef(null);
  const searchPanelRef = useRef(null);
  const searchInputRef = useRef(null);

  const prevCartCount = useRef(
    cart.reduce((total, item) => total + item.quantity, 0),
  );

  const totalQuantity = cart.reduce((total, item) => total + item.quantity, 0);
  const totalAmount = cart.reduce((total, item) => {
    const price =
      item.discountPrice > 0 ? item.discountPrice : item.originalPrice;
    return total + price * item.quantity;
  }, 0);

  const companyName = GeneralInfoList?.CompanyName || 'Anowara Rice Mill';
  const phoneNumber = Array.isArray(GeneralInfoList?.PhoneNumber)
    ? GeneralInfoList.PhoneNumber[0]
    : GeneralInfoList?.PhoneNumber;
  const phoneHref = phoneNumber
    ? `tel:${String(phoneNumber).replace(/[^+\d]/g, '')}`
    : null;

  const isHomePage = location.pathname === '/';

  const closeMenu = useCallback((returnFocus = true) => {
    setIsMenuOpen(false);
    if (returnFocus) hamburgerRef.current?.focus();
  }, []);

  const closeCart = useCallback((returnFocus = true) => {
    setIsCartMenuOpen(false);
    if (returnFocus) cartButtonRef.current?.focus();
  }, []);

  const closeDropdown = useCallback((returnFocus = false) => {
    setIsDropdownOpen(false);
    if (returnFocus) accountButtonRef.current?.focus();
  }, []);

  const closeSearch = useCallback((returnFocus = false) => {
    setIsSearchOpen(false);
    if (returnFocus) searchButtonRef.current?.focus();
  }, []);

  // Close everything on navigation (e.g. a link inside the mobile drawer)
  useEffect(() => {
    setIsMenuOpen(false);
    setIsCartMenuOpen(false);
    setIsDropdownOpen(false);
    setIsSearchOpen(false);
  }, [location.pathname]);

  // Open the cart drawer when an item is added (not on the checkout page)
  useEffect(() => {
    const currentCartCount = cart.reduce(
      (total, item) => total + item.quantity,
      0,
    );
    if (
      currentCartCount > prevCartCount.current &&
      !location.pathname.includes('/checkout')
    ) {
      setIsCartMenuOpen(true);
    }
    prevCartCount.current = currentCartCount;
  }, [cart, location.pathname]);

  // Close any open panel with Escape, returning focus to its trigger
  useEffect(() => {
    if (!isMenuOpen && !isCartMenuOpen && !isDropdownOpen && !isSearchOpen)
      return undefined;

    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      if (isCartMenuOpen) closeCart();
      else if (isMenuOpen) closeMenu();
      else if (isSearchOpen) closeSearch(true);
      else closeDropdown(true);
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [
    isMenuOpen,
    isCartMenuOpen,
    isDropdownOpen,
    isSearchOpen,
    closeCart,
    closeMenu,
    closeSearch,
    closeDropdown,
  ]);

  // Focus the search field when the panel opens
  useEffect(() => {
    if (!isSearchOpen) return undefined;
    const frame = requestAnimationFrame(() => searchInputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [isSearchOpen]);

  // Close the search panel on an outside click
  useEffect(() => {
    if (!isSearchOpen) return undefined;

    const handleClickOutside = (event) => {
      if (
        searchPanelRef.current?.contains(event.target) ||
        searchButtonRef.current?.contains(event.target)
      ) {
        return;
      }
      setIsSearchOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isSearchOpen]);

  // Move focus into a drawer when it opens
  useEffect(() => {
    if (isMenuOpen) mobileCloseRef.current?.focus();
  }, [isMenuOpen]);

  useEffect(() => {
    if (isCartMenuOpen) cartCloseRef.current?.focus();
  }, [isCartMenuOpen]);

  // Lock page scroll while a drawer is open
  useEffect(() => {
    if (!isMenuOpen && !isCartMenuOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isMenuOpen, isCartMenuOpen]);

  // Header blends into the hero gradient at the top of the home page and
  // solidifies once the user scrolls away from it
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the account dropdown on an outside click
  useEffect(() => {
    if (!isDropdownOpen) return undefined;

    const handleClickOutside = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isDropdownOpen]);

  const handleLogout = () => {
    closeDropdown();
    logout();
    navigate('/login');
  };

  const handleMenuLinkClick = (event) => {
    if (event.target.closest('a')) closeMenu(false);
  };

  const renderLogo = (imgClassName) =>
    GeneralInfoList?.PrimaryLogo ? (
      <ImageComponent
        imageName={GeneralInfoList.PrimaryLogo}
        className={imgClassName}
        altName={companyName}
        skeletonHeight={44}
      />
    ) : (
      <span className="text-[var(--primaryColor)] max-w-[190px] truncate text-lg font-bold tracking-tight sm:text-xl">
        {companyName}
      </span>
    );

  if (GeneralInfoListLoading) {
    return (
      <div
        className={isHomePage ? 'brandGradientBg -mb-[76px]' : 'bg-white'}
        aria-busy="true"
        aria-label="Loading header"
      >
        <div className="ds-container flex items-center gap-3 px-3 py-2 sm:px-4">
          <Skeleton width={140} height={36} />
          <Skeleton height={36} className="mx-4 hidden flex-1 lg:block" />
          <div className="ml-auto flex items-center gap-2">
            <Skeleton width={40} height={40} circle />
            <Skeleton width={40} height={40} circle />
            <Skeleton width={72} height={40} className="hidden sm:block" />
            <Skeleton width={40} height={40} circle />
          </div>
        </div>
      </div>
    );
  }

  const cartAriaLabel =
    totalQuantity > 0
      ? `Cart, ${totalQuantity} ${totalQuantity === 1 ? 'item' : 'items'}, total Tk. ${totalAmount.toLocaleString()}`
      : 'Cart, empty';

  const blended = isHomePage && !isScrolled && !isSearchOpen;

  return (
    <>
      {/* Sticky compact masthead: logo, menu and actions in one row.
          On the home page it overlaps the hero (-mb-[76px], the header height
          at the current logo size) and stays transparent so the hero gradient
          shows through until the user scrolls. */}
      <div
        className={`sticky top-0 z-40 transition-colors duration-300 ${
          isHomePage ? '-mb-[76px]' : ''
        } ${blended ? 'bg-transparent' : 'brandGradientBg '}`}
      >
        <div className="ds-container  px-3 sm:px-4">
          <div className="flex items-center gap-1 py-2 sm:gap-2">
            <Link
              to="/"
              className={`flex shrink-0 items-center rounded-lg ${focusRing}`}
              aria-label={`${companyName} home`}
            >
              {renderLogo(
                'h-15 w-auto max-w-[130px] object-contain mix-blend-multiply sm:max-w-[160px] lg:max-w-[150px] xl:max-w-[185px]',
              )}
            </Link>

            {/* Primary navigation, inline in the same row (desktop) */}
            <div className="mx-1 hidden min-w-0 flex-1 lg:block xl:mx-3">
              <MenuBar />
            </div>

            {/* Right actions */}
            <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
              {/* Search toggle — opens the search panel below the row */}
              <button
                ref={searchButtonRef}
                type="button"
                onClick={() => {
                  if (!isSearchOpen) closeDropdown();
                  setIsSearchOpen((prev) => !prev);
                }}
                className={`hidden h-10 w-10 items-center justify-center rounded-full text-[var(--primaryColor)] transition-colors hover:bg-[var(--ds-husk)] lg:flex ${isSearchOpen ? 'bg-[var(--ds-husk)]' : ''} ${focusRing}`}
                aria-label={isSearchOpen ? 'Close search' : 'Search products'}
                aria-expanded={isSearchOpen}
                aria-controls="header-search-panel"
              >
                {isSearchOpen ? (
                  <FiX className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <CiSearch className="h-6 w-6" aria-hidden="true" />
                )}
              </button>

              {phoneNumber && (
                <a
                  href={phoneHref}
                  className={`mr-1 hidden items-center gap-2 rounded-full py-2 pl-2 pr-3 hover:bg-[var(--ds-husk)] xl:flex ${focusRing}`}
                  aria-label={`Call to order at ${phoneNumber}`}
                >
                  <span className="bg-[var(--primaryColor)] text-white flex h-8 w-8 items-center justify-center rounded-full">
                    <FiPhone className="text-sm" aria-hidden="true" />
                  </span>
                  <span className="whitespace-nowrap text-[15px] font-semibold text-[var(--primaryColor)]">
                    {phoneNumber}
                  </span>
                </a>
              )}

              <Link
                to="/user/wishlist"
                className={`hidden h-10 items-center gap-1.5 rounded-full px-2.5 text-[var(--primaryColor)] transition-colors hover:bg-[var(--ds-husk)] lg:flex ${focusRing}`}
                aria-label={
                  wishlist.length > 0
                    ? `Wishlist, ${wishlist.length} saved items`
                    : 'Wishlist'
                }
              >
                <span className="relative flex">
                  <CiHeart className="h-6 w-6" aria-hidden="true" />
                  {wishlist.length > 0 && (
                    <span
                      aria-hidden="true"
                      className="bg-[var(--primaryColor)] text-white absolute -right-2 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-semibold"
                    >
                      {wishlist.length}
                    </span>
                  )}
                </span>
                <span className="hidden text-sm font-medium xl:block">
                  Wishlist
                </span>
              </Link>

              {/* Cart, shown as a weigh slip: dashed tear-off edge, live total on wide screens */}
              <button
                ref={cartButtonRef}
                type="button"
                onClick={() => {
                  setIsSearchOpen(false);
                  closeDropdown();
                  setIsCartMenuOpen(true);
                }}
                className={`bg-[var(--primaryColor)] text-white relative flex h-10 items-center gap-2 rounded-full py-2 pl-3 pr-3 transition-opacity hover:opacity-90 ${focusRing}`}
                aria-label={cartAriaLabel}
                aria-expanded={isCartMenuOpen}
                aria-controls="cart-drawer"
              >
                <CiShoppingCart className="h-6 w-6" aria-hidden="true" />
                <span className="hidden whitespace-nowrap border-l border-dashed border-white/40 pl-2 text-sm font-semibold tabular-nums xl:block">
                  {totalQuantity > 0
                    ? `Tk. ${totalAmount.toLocaleString()}`
                    : 'Cart'}
                </span>
                {totalQuantity > 0 && (
                  <span
                    aria-hidden="true"
                    className="bg-[var(--ds-green-ink)] text-white absolute -right-1 -top-1.5 flex h-5 min-w-5 -rotate-6 items-center justify-center rounded-full px-1 text-[11px] font-bold ring-2 ring-white"
                  >
                    {totalQuantity}
                  </span>
                )}
              </button>

              {/* Order Now button — direct to checkout */}
              <Link
                to="/checkout"
                className="bg-[var(--ds-green-ink)] text-white h-10 items-center gap-2 rounded-full px-4 py-2 font-semibold transition-opacity hover:opacity-90 flex"
                aria-label="Order now"
              >
                Order Now
              </Link>

              {user ? (
                <div ref={accountRef} className="relative">
                  <button
                    ref={accountButtonRef}
                    type="button"
                    onClick={() => {
                      if (!isDropdownOpen) setIsSearchOpen(false);
                      setIsDropdownOpen((prev) => !prev);
                    }}
                    className={`flex items-center gap-0.5 rounded-full p-0.5 hover:bg-[var(--ds-husk)] ${focusRing}`}
                    aria-label={`Account menu${user.fullName ? ` for ${user.fullName}` : ''}`}
                    aria-expanded={isDropdownOpen}
                    aria-haspopup="true"
                  >
                    {user?.userImage &&
                    typeof user.userImage === 'string' &&
                    user.userImage.trim() !== '' ? (
                      <ImageComponent
                        imageName={user.userImage}
                        className="h-9 w-9 rounded-full object-cover ring-1 ring-[var(--ds-chaff)]"
                        altName={user.fullName || 'Your account'}
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="bg-[var(--primaryColor)] text-white flex h-9 w-9 items-center justify-center rounded-full text-base font-semibold"
                      >
                        {(user?.fullName &&
                          user.fullName.trim().charAt(0).toUpperCase()) ||
                          'U'}
                      </span>
                    )}
                    <FiChevronDown
                      aria-hidden="true"
                      className={`hidden text-sm text-[var(--ds-ink-soft)] motion-safe:transition-transform xl:block ${
                        isDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isDropdownOpen && (
                    <div
                      aria-label="Account"
                      className="motion-safe:animate-fadeIn absolute right-0 top-[calc(100%+10px)] z-50 w-56 rounded-xl border border-[var(--ds-chaff)] bg-white p-2 shadow-xl"
                    >
                      {(user.fullName || user.email) && (
                        <div className="border-b border-[var(--ds-chaff)] px-3 py-2">
                          {user.fullName && (
                            <p className="truncate text-sm font-semibold text-[var(--primaryColor)]">
                              {user.fullName}
                            </p>
                          )}
                          {user.email && (
                            <p className="truncate text-xs text-[var(--ds-ink-soft)]">
                              {user.email}
                            </p>
                          )}
                        </div>
                      )}
                      <Link
                        to="/user/home"
                        onClick={() => closeDropdown()}
                        className={`mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--primaryColor)] hover:bg-[var(--ds-husk)] ${focusRing}`}
                      >
                        <IoPersonOutline
                          className="h-5 w-5 shrink-0"
                          aria-hidden="true"
                        />
                        My account
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-red-600 hover:bg-red-50 ${focusRing}`}
                      >
                        <IoIosLogOut
                          className="shrink-0 text-lg"
                          aria-hidden="true"
                        />
                        Log out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  to="/login"
                  className={`hidden h-10 items-center gap-1.5 rounded-full px-2.5 text-[var(--primaryColor)] transition-colors hover:bg-[var(--ds-husk)] lg:flex ${focusRing}`}
                  aria-label="Login or register"
                >
                  <IoPersonOutline className="h-6 w-6" aria-hidden="true" />
                  <span className="hidden whitespace-nowrap text-sm font-medium xl:block">
                    Login / Register
                  </span>
                </Link>
              )}

              {/* Hamburger at the far right on mobile; its drawer holds search, wishlist and login */}
              <button
                ref={hamburgerRef}
                type="button"
                onClick={() => {
                  setIsSearchOpen(false);
                  setIsMenuOpen(true);
                }}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[22px] text-[var(--primaryColor)] transition-colors hover:bg-[var(--ds-husk)] lg:hidden ${focusRing}`}
                aria-label="Open menu"
                aria-expanded={isMenuOpen}
                aria-controls="mobile-menu"
              >
                <FiMenu aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Click-to-open search panel */}
          <div
            ref={searchPanelRef}
            id="header-search-panel"
            inert={!isSearchOpen}
            className={`overflow-hidden motion-safe:transition-[max-height,opacity] motion-safe:duration-300 ease-out ${
              isSearchOpen ? 'max-h-24 opacity-100' : 'max-h-0 opacity-0'
            }`}
          >
            <div className="mx-auto w-full max-w-2xl pb-3.5 pt-1.5">
              <HeaderSearch inputRef={searchInputRef} />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile menu drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${
          isMenuOpen ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
        aria-hidden={!isMenuOpen}
      >
        <div
          className={`absolute inset-0 bg-black/50 motion-safe:transition-opacity motion-safe:duration-300 ${
            isMenuOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => closeMenu()}
        />
        <div
          id="mobile-menu"
          inert={!isMenuOpen}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="absolute inset-y-0 right-0 flex w-[85vw] max-w-xs flex-col bg-white shadow-xl motion-safe:transition-transform motion-safe:duration-300"
          style={{
            transform: isMenuOpen ? 'translateX(0)' : 'translateX(100%)',
          }}
          onClick={handleMenuLinkClick}
        >
          <div className="flex items-center justify-between border-b border-[var(--ds-chaff)] p-4">
            <Link
              to="/"
              aria-label={`${companyName} home`}
              className={`rounded-lg ${focusRing}`}
            >
              {renderLogo('h-10 w-auto max-w-[160px] object-contain')}
            </Link>
            <button
              ref={mobileCloseRef}
              type="button"
              onClick={() => closeMenu()}
              className={`flex h-10 w-10 items-center justify-center rounded-full text-2xl text-[var(--primaryColor)] hover:bg-[var(--ds-husk)] ${focusRing}`}
              aria-label="Close menu"
              tabIndex={isMenuOpen ? 0 : -1}
            >
              <FiX aria-hidden="true" />
            </button>
          </div>

          <div className="border-b border-[var(--ds-chaff)] px-4 py-3">
            <HeaderSearch />
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="px-4 pt-3">
              <Link
                to="/user/wishlist"
                className={`flex items-center gap-3 rounded-xl border border-[var(--ds-chaff)] px-4 py-3 text-sm font-medium text-[var(--primaryColor)] transition-colors hover:bg-[var(--ds-husk)] ${focusRing}`}
                aria-label={
                  wishlist.length > 0
                    ? `Wishlist, ${wishlist.length} saved items`
                    : 'Wishlist'
                }
              >
                <CiHeart className="h-6 w-6 shrink-0" aria-hidden="true" />
                Wishlist
                {wishlist.length > 0 && (
                  <span
                    aria-hidden="true"
                    className="bg-[var(--primaryColor)] text-white ml-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-semibold"
                  >
                    {wishlist.length}
                  </span>
                )}
              </Link>
            </div>
            <MobileMenu />
          </div>

          <div className="border-t border-[var(--ds-chaff)] p-4">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  handleLogout();
                }}
                className={`bg-[var(--primaryColor)] text-white flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium ${focusRing}`}
                aria-label="Log out"
                tabIndex={isMenuOpen ? 0 : -1}
              >
                <IoIosLogOut className="text-lg" aria-hidden="true" />
                Log out
              </button>
            ) : (
              <Link
                to="/login"
                className={`bg-[var(--primaryColor)] text-white flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium ${focusRing}`}
                aria-label="Login or register"
                tabIndex={isMenuOpen ? 0 : -1}
              >
                <IoPersonOutline className="h-5 w-5" aria-hidden="true" />
                Login / Register
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Cart drawer */}
      <div
        className={`fixed inset-0 z-50 ${
          isCartMenuOpen ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
        aria-hidden={!isCartMenuOpen}
      >
        <div
          className={`absolute inset-0 bg-black/50 motion-safe:transition-opacity motion-safe:duration-300 ${
            isCartMenuOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => closeCart()}
        />
        <div
          id="cart-drawer"
          inert={!isCartMenuOpen}
          role="dialog"
          aria-modal="true"
          aria-label="Shopping cart"
          className="absolute inset-y-0 right-0 flex w-[92vw] max-w-[400px] flex-col bg-white shadow-xl motion-safe:transition-transform motion-safe:duration-300"
          style={{
            transform: isCartMenuOpen ? 'translateX(0)' : 'translateX(100%)',
          }}
        >
          <div className="flex items-center justify-between border-b border-[var(--ds-chaff)] px-4 py-4">
            <h2 className="text-lg font-semibold text-[var(--primaryColor)]">
              Your cart
            </h2>
            <span className="text-sm text-[var(--ds-ink-soft)]">
              {totalQuantity} {totalQuantity === 1 ? 'item' : 'items'}
            </span>
            <button
              ref={cartCloseRef}
              type="button"
              onClick={() => closeCart()}
              className={`flex h-10 w-10 items-center justify-center rounded-full text-2xl text-[var(--primaryColor)] hover:bg-[var(--ds-husk)] ${focusRing}`}
              aria-label="Close cart"
              tabIndex={isCartMenuOpen ? 0 : -1}
            >
              <FiX aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-3 pb-4 pt-3">
            <Cart onCloseCartMenu={() => closeCart(false)} />
          </div>
        </div>
      </div>
    </>
  );
};

export default Headers;
