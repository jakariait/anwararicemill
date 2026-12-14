import { useState, memo, useRef, useCallback, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FaAngleDown } from 'react-icons/fa6';
import { NAV_LINKS, MORE_LINKS } from './navLinks.js';

const MenuBar = () => {
  return (
    <nav aria-label="Primary" className="min-w-0">
      <ul className="flex items-center justify-center gap-0.5 xl:gap-1">
        {NAV_LINKS.map((item) => (
          <MenuItem
            key={item.name}
            label={
              <Link to={item.path} className="block">
                {item.name}
              </Link>
            }
          />
        ))}

        <MenuItem
          label={
            <div className="flex items-center gap-1 whitespace-nowrap cursor-pointer">
              More <FaAngleDown />
            </div>
          }
        >
          <SubMenu items={MORE_LINKS} />
        </MenuItem>
      </ul>
    </nav>
  );
};

// ✅ Optimized MenuItem Component with better hover handling
const MenuItem = memo(function MenuItem({ label, children }) {
  const [isOpen, setIsOpen] = useState(false);
  const timerRef = useRef(null);
  const menuRef = useRef(null);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
  }, []);

  const openMenu = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsOpen(true);
  }, []);

  const handleMouseEnter = useCallback(() => {
    if (children) {
      openMenu();
    }
  }, [children, openMenu]);

  const handleMouseLeave = useCallback(() => {
    if (children) {
      timerRef.current = setTimeout(closeMenu, 300);
    }
  }, [children, closeMenu]);

  // Handle click outside to close menu
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        closeMenu();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () =>
        document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen, closeMenu]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  return (
    <li
      ref={menuRef}
      className="relative group"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className="whitespace-nowrap rounded-lg px-2.5 py-2 text-[15px] font-medium text-gray-800 transition-colors hover:bg-gray-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primaryColor)]">
        {label}
      </div>

      {/* Use CSS transition for smoother animation */}
      <div
        className={`absolute left-0 top-full z-50 mt-1.5 w-60 rounded-xl border border-gray-200 bg-white p-1.5 shadow-xl transition-all duration-200 ${
          isOpen
            ? 'opacity-100 visible transform translate-y-0'
            : 'opacity-0 invisible transform -translate-y-2'
        }`}
        onMouseEnter={openMenu}
        onMouseLeave={handleMouseLeave}
      >
        {children}
      </div>
    </li>
  );
});

// ✅ Optimized SubMenu Component using Links instead of navigate
const SubMenu = memo(function SubMenu({ items }) {
  return (
    <ul className="text-gray-800">
      {items?.map((item) => (
        <li key={item.name} className="px-1 py-0.5">
          <Link
            to={item.path}
            className="block w-full rounded-lg px-3 py-2 text-left text-[15px] transition-colors duration-150 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primaryColor)]"
          >
            {item.name}
          </Link>
        </li>
      ))}
    </ul>
  );
});

export default MenuBar;
