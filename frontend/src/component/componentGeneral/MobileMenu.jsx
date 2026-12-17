import { Link } from 'react-router-dom';
import { NAV_LINKS } from './navLinks.js';

const MobileMenu = () => {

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
        </ul>
      </nav>
    </div>
  );
};

export default MobileMenu;
