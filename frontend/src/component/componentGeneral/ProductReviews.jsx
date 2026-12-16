import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { AlertCircle, Check, MessageSquare, Send, Star } from 'lucide-react';
import useAuthUserStore from '../../store/AuthUserStore.js';

const RATING_LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];
const MAX_COMMENT = 500;
const PAGE_SIZE = 5;

const StarRating = ({ value, readOnly, onChange, disabled, size = 'md' }) => {
  const [hover, setHover] = useState(0);
  const sizeClass =
    size === 'small' ? 'w-4 h-4' : size === 'large' ? 'w-8 h-8' : 'w-7 h-7';
  const active = !readOnly && hover ? hover : value;

  return (
    <div
      className="flex items-center gap-0.5"
      onMouseLeave={() => setHover(0)}
      role={readOnly ? 'img' : 'radiogroup'}
      aria-label={readOnly ? `${value} out of 5 stars` : 'Rating'}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(active);
        const icon = (
          <Star
            className={`${sizeClass} transition-colors ${
              filled
                ? 'text-amber-400 fill-amber-400'
                : 'text-gray-200 fill-gray-200'
            }`}
            aria-hidden="true"
            focusable="false"
          />
        );
        if (readOnly) return <span key={star}>{icon}</span>;
        return (
          <button
            key={star}
            type="button"
            disabled={disabled}
            onClick={() => onChange?.(star)}
            onMouseEnter={() => setHover(star)}
            onFocus={() => setHover(star)}
            onBlur={() => setHover(0)}
            className="rounded p-0.5 cursor-pointer transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-not-allowed disabled:opacity-60"
            aria-label={`${star} star${star === 1 ? '' : 's'}`}
            aria-checked={star === value}
            role="radio"
          >
            {icon}
          </button>
        );
      })}
    </div>
  );
};

const Avatar = ({ name }) => {
  const initial = (name || 'A').trim().charAt(0).toUpperCase();
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-900 text-sm font-semibold text-white">
      {initial}
    </div>
  );
};

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : '';

const ReviewSkeleton = () => (
  <div className="animate-pulse space-y-3 py-5">
    <div className="flex items-center gap-3">
      <div className="h-10 w-10 rounded-full bg-gray-200" />
      <div className="space-y-2">
        <div className="h-3 w-28 rounded bg-gray-200" />
        <div className="h-3 w-20 rounded bg-gray-100" />
      </div>
    </div>
    <div className="h-3 w-full rounded bg-gray-100" />
    <div className="h-3 w-2/3 rounded bg-gray-100" />
  </div>
);

const ProductReviews = ({ productId }) => {
  const apiBaseUrl = import.meta.env.VITE_API_URL;

  const { user, token } = useAuthUserStore();

  const [reviews, setReviews] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [rating, setRating] = useState(0);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [visible, setVisible] = useState(PAGE_SIZE);

  const fetchReviews = async () => {
    try {
      const res = await axios.get(`${apiBaseUrl}/product-reviews/${productId}`);
      setReviews(res.data?.data || []);
    } catch (err) {
      console.error('Failed to fetch reviews:', err);
      setReviews([]);
    } finally {
      setFetching(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return;
    if (rating === 0) return setError('Please select a star rating.');
    if (!newComment.trim())
      return setError('Please write a few words about the product.');

    setError('');
    setLoading(true);
    try {
      await axios.post(
        `${apiBaseUrl}/product-reviews`,
        { productId, rating, comment: newComment.trim() },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setSubmitted(true);
      setNewComment('');
      setRating(0);
      fetchReviews();
    } catch (err) {
      console.error(err);
      setError('Could not submit your review. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (productId) {
      setFetching(true);
      fetchReviews();
    }
  }, [productId]);

  const totalReviews = reviews.length;

  const averageRating = useMemo(
    () =>
      totalReviews > 0
        ? reviews.reduce((s, r) => s + Number(r.rating || 0), 0) / totalReviews
        : 0,
    [reviews, totalReviews],
  );

  const distribution = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach((r) => {
      const key = Math.round(Number(r.rating || 0));
      if (counts[key] !== undefined) counts[key] += 1;
    });
    return counts;
  }, [reviews]);

  const sortedReviews = useMemo(() => {
    const list = [...reviews];
    if (sortBy === 'highest') list.sort((a, b) => b.rating - a.rating);
    else if (sortBy === 'lowest') list.sort((a, b) => a.rating - b.rating);
    else
      list.sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
      );
    return list;
  }, [reviews, sortBy]);

  return (
    <section
      className="mt-6 w-full rounded-2xl border border-gray-200 bg-white p-4 sm:p-6"
      aria-labelledby="reviews-heading"
    >
      <h2 id="reviews-heading" className="text-xl font-semibold text-gray-900">
        Customer reviews
      </h2>

      {/* Summary */}
      <div className="mt-5 grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-10">
        <div className="flex items-center gap-4 sm:flex-col sm:items-start sm:gap-2">
          <span className="text-5xl font-semibold leading-none tracking-tight text-gray-900">
            {averageRating ? averageRating.toFixed(1) : '0.0'}
          </span>
          <div className="space-y-1">
            <StarRating value={averageRating} readOnly size="small" />
            <p className="text-sm text-gray-500">
              Based on {totalReviews} review{totalReviews === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        <ul className="space-y-1.5" aria-label="Rating breakdown">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = distribution[star];
            const pct = totalReviews ? (count / totalReviews) * 100 : 0;
            return (
              <li key={star} className="flex items-center gap-3 text-sm">
                <span className="flex w-8 items-center gap-1 text-gray-600">
                  {star}
                  <Star
                    className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                    aria-hidden="true"
                  />
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-amber-400 transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-8 text-right tabular-nums text-gray-500">
                  {count}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Write a review */}
      <div className="mt-8 rounded-xl bg-gray-50 p-4 sm:p-5">
        {user ? (
          submitted ? (
            <div className="flex items-start gap-3" role="status">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Check className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-gray-900">
                  Thanks for your review
                </p>
                <p className="text-sm text-gray-600">
                  It will appear here once it has been approved.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-2 cursor-pointer text-sm font-medium text-blue-600 hover:underline"
                >
                  Write another review
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="flex flex-col gap-4"
              noValidate
            >
              <h3 className="font-semibold text-gray-900">Write a review</h3>

              <div className="flex flex-wrap items-center gap-3">
                <StarRating
                  value={rating}
                  onChange={(v) => {
                    setRating(v);
                    setError('');
                  }}
                  disabled={loading}
                  size="large"
                />
                <span
                  className="min-h-5 text-sm font-medium text-amber-600"
                  aria-live="polite"
                >
                  {RATING_LABELS[rating]}
                </span>
              </div>

              <div>
                <label htmlFor="review-comment" className="sr-only">
                  Your review
                </label>
                <textarea
                  id="review-comment"
                  placeholder="What did you like or dislike? How is the quality?"
                  className="w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
                  rows="4"
                  maxLength={MAX_COMMENT}
                  value={newComment}
                  onChange={(e) => {
                    setNewComment(e.target.value);
                    setError('');
                  }}
                  disabled={loading}
                />
                <p className="mt-1 text-right text-xs text-gray-400 tabular-nums">
                  {newComment.length}/{MAX_COMMENT}
                </p>
              </div>

              {error && (
                <p
                  className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
                  role="alert"
                >
                  <AlertCircle
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:self-start"
              >
                {loading ? (
                  <>
                    <span
                      className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                      aria-hidden="true"
                    />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" /> Submit
                    review
                  </>
                )}
              </button>
            </form>
          )
        ) : (
          <div className="flex flex-col items-center gap-2 py-2 text-center sm:flex-row sm:justify-between sm:text-left">
            <p className="text-sm text-gray-600">
              Sign in to share your experience with this product.
            </p>
            <a
              href="/login"
              className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-800"
            >
              Sign in
            </a>
          </div>
        )}
      </div>

      {/* Review list */}
      <div className="mt-8">
        {totalReviews > 1 && (
          <div className="flex items-center justify-between border-b border-gray-200 pb-3">
            <p className="text-sm text-gray-500">
              Showing {Math.min(visible, totalReviews)} of {totalReviews}
            </p>
            <div className="flex items-center gap-2">
              <label htmlFor="review-sort" className="text-sm text-gray-500">
                Sort by
              </label>
              <select
                id="review-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="cursor-pointer rounded-lg border border-gray-300 bg-white px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="newest">Newest</option>
                <option value="highest">Highest rated</option>
                <option value="lowest">Lowest rated</option>
              </select>
            </div>
          </div>
        )}

        {fetching ? (
          <div className="divide-y divide-gray-100">
            <ReviewSkeleton />
            <ReviewSkeleton />
          </div>
        ) : totalReviews === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400">
              <MessageSquare className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="font-medium text-gray-900">No reviews yet</p>
            <p className="text-sm text-gray-500">
              Be the first to review this product.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {sortedReviews.slice(0, visible).map((review) => {
              const name =
                review.userName || review.user?.fullName || 'Anonymous';
              return (
                <li key={review._id} className="flex gap-3 py-5 sm:gap-4">
                  <Avatar name={name} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <span className="font-medium text-gray-900">{name}</span>
                      <time
                        className="text-xs text-gray-400"
                        dateTime={review.createdAt}
                      >
                        {formatDate(review.createdAt)}
                      </time>
                    </div>
                    <div className="mt-1">
                      <StarRating value={review.rating} readOnly size="small" />
                    </div>
                    <p className="mt-2 break-words text-sm leading-relaxed text-gray-700">
                      {review.comment}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {!fetching && visible < totalReviews && (
          <button
            type="button"
            onClick={() => setVisible((v) => v + PAGE_SIZE)}
            className="mx-auto mt-2 block cursor-pointer rounded-lg border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            Show more reviews
          </button>
        )}
      </div>
    </section>
  );
};

export default ProductReviews;
