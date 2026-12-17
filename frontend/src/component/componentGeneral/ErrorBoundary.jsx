import { useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ErrorBoundary({ children, fallback }) {
  const [state, setState] = useState({
    hasError: false,
    error: null,
  });

  if (state.hasError && fallback) {
    return fallback;
  }

  if (state.hasError) {
    return (
      <section className="brandGradientBg py-10 sm:py-14">
        <div className="ds-container">
          <div className="mx-auto max-w-2xl text-center">
            <AlertCircle className="mx-auto mb-4 size-12 text-[var(--ds-jute,#b45309)]" aria-hidden="true" />
            <h2 className="text-2xl font-bold text-[var(--primaryColor)] mb-2">
              Something went wrong
            </h2>
            <p className="mb-6 text-[var(--ds-ink-soft)]">
              {state.error?.message || 'An unexpected error occurred.'}
            </p>
            <button
              onClick={() => {
                setState({ hasError: false, error: null });
              }}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--ds-chaff)] bg-white px-6 py-2.5 text-sm font-semibold text-[var(--primaryColor)] shadow-sm hover:bg-[var(--ds-chaff)] transition"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Try again
            </button>
            <p className="mt-4 text-sm text-[var(--ds-ink-soft)]">
              Or{' '}
              <Link
                to="/shop"
                className="text-[var(--secondaryColor)] font-medium underline hover:text-[var(--ds-green-ink)]"
              >
                browse the shop
              </Link>
            </p>
          </div>
        </div>
      </section>
    );
  }

  return children;
}
