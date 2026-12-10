import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Send, MessageCircle, CornerDownRight, Search } from 'lucide-react';
import { toast } from 'sonner';
import useAuthUserStore from '../../store/AuthUserStore.js';

const MAX_QUESTION = 300;
const PAGE_SIZE = 5;

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : '';

const Avatar = ({ name }) => (
  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-900 text-sm font-semibold text-white">
    {(name || 'A').trim().charAt(0).toUpperCase()}
  </div>
);

const QuestionSkeleton = () => (
  <div className="animate-pulse space-y-3 py-5">
    <div className="flex items-center gap-3">
      <div className="h-9 w-9 rounded-full bg-gray-200" />
      <div className="h-3 w-2/3 rounded bg-gray-200" />
    </div>
    <div className="ml-12 h-3 w-1/2 rounded bg-gray-100" />
  </div>
);

const ProductQuestionsSection = ({ productId }) => {
  const apiBaseUrl = import.meta.env.VITE_API_URL;

  const { user, token } = useAuthUserStore();
  const userId = user?._id;

  const [questions, setQuestions] = useState([]);
  const [newQuestion, setNewQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [search, setSearch] = useState('');
  const [visible, setVisible] = useState(PAGE_SIZE);

  // Fetch questions for this product
  const fetchQuestions = async () => {
    try {
      const res = await axios.get(
        `${apiBaseUrl}/products/${productId}/questions`,
      );
      setQuestions(res.data.questions || []);
    } catch (error) {
      console.error('Failed to fetch questions:', error);
    } finally {
      setFetching(false);
    }
  };

  // Submit new question
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newQuestion.trim()) return;

    setLoading(true);
    try {
      await axios.post(
        `${apiBaseUrl}/products/${productId}/questions`,
        {
          question: newQuestion.trim(),
          userId, // optional if using token
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      toast.success('Question submitted successfully!');
      setNewQuestion('');
      fetchQuestions(); // refresh list
    } catch (error) {
      console.error(error);
      toast.error('Failed to submit question');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (productId) {
      setFetching(true);
      fetchQuestions();
    }
  }, [productId]);

  const answered = useMemo(
    () => questions.filter((q) => q.status === 'answered'),
    [questions],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return answered;
    return answered.filter(
      (q) =>
        q.question?.toLowerCase().includes(term) ||
        q.answer?.toLowerCase().includes(term),
    );
  }, [answered, search]);

  return (
    <section
      className="mt-6 w-full rounded-2xl border border-gray-200 bg-white p-4 sm:p-6"
      aria-labelledby="qa-heading"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 id="qa-heading" className="text-xl font-semibold text-gray-900">
            Questions & answers
          </h2>
          <p className="mt-0.5 text-sm text-gray-500">
            Ask about sizing, specs or delivery and get an answer from our team.
          </p>
        </div>
      </div>

      {/* Ask a question */}
      <div className="mt-5 rounded-xl bg-gray-50 p-4">
        {user ? (
          <form onSubmit={handleSubmit} noValidate>
            <label htmlFor="ask-question" className="sr-only">
              Ask a question about this product
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id="ask-question"
                type="text"
                placeholder="Type your question here..."
                maxLength={MAX_QUESTION}
                className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                disabled={loading}
              />
              <button
                type="submit"
                disabled={loading || !newQuestion.trim()}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 disabled:cursor-not-allowed disabled:bg-gray-300"
              >
                {loading ? (
                  <>
                    <span
                      className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                      aria-hidden="true"
                    />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send size={16} aria-hidden="true" /> Ask question
                  </>
                )}
              </button>
            </div>
            <p className="mt-2 text-xs text-gray-400">
              Your question appears here after it has been answered.
              {newQuestion.length > MAX_QUESTION * 0.8 && (
                <span className="float-right tabular-nums">
                  {newQuestion.length}/{MAX_QUESTION}
                </span>
              )}
            </p>
          </form>
        ) : (
          <div className="flex flex-col items-center gap-2 text-center sm:flex-row sm:justify-between sm:text-left">
            <p className="text-sm text-gray-600">
              Sign in to ask a question about this product.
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

      {/* Questions list */}
      <div className="mt-6">
        {answered.length > 4 && (
          <div className="relative mb-2">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
              aria-hidden="true"
            />
            <label htmlFor="qa-search" className="sr-only">
              Search questions
            </label>
            <input
              id="qa-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisible(PAGE_SIZE);
              }}
              placeholder="Search questions and answers"
              className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        )}

        {fetching ? (
          <div className="divide-y divide-gray-100">
            <QuestionSkeleton />
            <QuestionSkeleton />
          </div>
        ) : answered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400">
              <MessageCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="font-medium text-gray-900">No questions yet</p>
            <p className="text-sm text-gray-500">
              Be the first to ask about this product.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">
            No questions match &ldquo;{search}&rdquo;.
          </p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {filtered.slice(0, visible).map((q) => {
              const asker = q?.userId?.fullName || 'Anonymous';
              return (
                <li key={q._id} className="py-5">
                  <div className="flex gap-3">
                    <Avatar name={asker} />
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-medium text-gray-900">
                        {q.question}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-400">
                        {asker}
                        {q.createdAt && (
                          <> &middot; {formatDate(q.createdAt)}</>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="ml-12 mt-3 flex gap-2 rounded-xl bg-emerald-50 p-3">
                    <CornerDownRight
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-emerald-700">
                        Answer
                      </p>
                      <p className="mt-0.5 break-words text-sm leading-relaxed text-gray-800">
                        {q.answer}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {!fetching && visible < filtered.length && (
          <button
            type="button"
            onClick={() => setVisible((v) => v + PAGE_SIZE)}
            className="mx-auto mt-2 block cursor-pointer rounded-lg border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            Show more questions
          </button>
        )}
      </div>
    </section>
  );
};

export default ProductQuestionsSection;
