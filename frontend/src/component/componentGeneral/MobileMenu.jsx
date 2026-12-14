import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiChevronDown, FiChevronUp } from 'react-icons/fi';
import { NAV_LINKS, MORE_LINKS } from './navLinks.js';

const MobileMenu = () => {
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  return (
    <div className="lg:hidden">
      <nav aria-label="Primary" className="p-1">
        <ul className="space-y-2">
          {NAV_LINKS.map((item) => (
            <li key={item.name}>
              <Link to={item.path} className="block p-3 font-semibold">
                {item.name}
              </Link>
            </li>
          ))}

          <li>
            <div className="flex justify-between items-center p-3">
              <span className="font-semibold">More</span>
              <button
                type="button"
                onClick={() => setIsMoreOpen((prev) => !prev)}
                className="text-xl"
                aria-expanded={isMoreOpen}
                aria-label="Toggle More links"
              >
                {isMoreOpen ? <FiChevronUp /> : <FiChevronDown />}
              </button>
            </div>

            {isMoreOpen && (
              <ul className="pl-6">
                {MORE_LINKS.map((item) => (
                  <li key={item.name} className="py-2">
                    <Link to={item.path} className="block font-medium">
                      {item.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </li>
        </ul>
      </nav>
    </div>
  );
};

export default MobileMenu;
