import { Link } from 'react-router-dom';

const CheckoutHeader = ({ user }) => {
  return (
    <div className="mb-6 sm:mb-8">
      <nav aria-label="breadcrumb">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-[var(--ds-ink-soft)]">
          <li>
            <Link
              to="/"
              className="transition hover:text-[var(--primaryColor)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primaryColor)]"
            >
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li
            aria-current="page"
            className="font-medium text-[var(--primaryColor)]"
          >
            Checkout
          </li>
        </ol>
      </nav>

      <h1 className="mt-2 text-3xl font-bold italic leading-tight text-[var(--primaryColor)] sm:text-4xl">
        Checkout
      </h1>
      <p className="mt-2 max-w-xl leading-relaxed text-[var(--ds-ink-soft)]">
        Check your rice bags, add your delivery address, and pay cash when your
        order arrives.
      </p>

      {/* Login/Register prompt */}
      {!user && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-dashed border-[var(--secondaryColor)]/40 bg-white/70 px-4 py-3 text-sm text-[var(--ds-ink-soft)]">
          <p>
            Have an account? Log in to use your reward points and saved address.
          </p>
          <span className="flex shrink-0 gap-2 sm:ml-auto">
            <Link to="/login" className="ds-btn ds-btn-primary px-4 py-1.5">
              Log in
            </Link>
            <Link to="/register" className="ds-btn ds-btn-outline px-4 py-1.5">
              Register
            </Link>
          </span>
        </div>
      )}
    </div>
  );
};

export default CheckoutHeader;
