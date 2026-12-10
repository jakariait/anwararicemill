import { useEffect, useId, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CiSearch } from 'react-icons/ci';

const HeaderSearch = ({ className = '', inputRef }) => {
  const navigate = useNavigate();
  const inputId = useId();
  const [searchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(
    searchParams.get('search') || '',
  );

  // Keep the field in sync when the shop URL changes search behind it
  useEffect(() => {
    setSearchInput(searchParams.get('search') || '');
  }, [searchParams]);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (searchInput.trim()) {
      navigate(`/shop?search=${encodeURIComponent(searchInput.trim())}&page=1`);
    }
  };

  return (
    <form
      role="search"
      aria-label="Product search"
      onSubmit={handleSubmit}
      className={`flex h-12 w-full items-center gap-1 rounded-xl border border-gray-300 bg-gray-50 pl-3.5 pr-1.5 transition-colors focus-within:border-[var(--primaryColor)] focus-within:bg-white focus-within:ring-2 focus-within:ring-[var(--primaryColor)]/20 ${className}`}
    >
      <CiSearch className="h-6 w-6 shrink-0 text-gray-500" aria-hidden="true" />
      <label htmlFor={inputId} className="sr-only">
        Search products
      </label>
      <input
        ref={inputRef}
        id={inputId}
        type="search"
        placeholder="Search rice varieties and brands"
        value={searchInput}
        onChange={(event) => setSearchInput(event.target.value)}
        className="min-w-0 flex-1 bg-transparent text-base text-gray-800 outline-none placeholder:text-gray-500 [&::-webkit-search-cancel-button]:hidden"
      />
      <button
        type="submit"
        className="primaryBgColor accentTextColor h-10 shrink-0 rounded-lg px-4 text-[15px] font-medium transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primaryColor)] focus-visible:ring-offset-2 sm:px-5"
      >
        Search
      </button>
    </form>
  );
};

export default HeaderSearch;
