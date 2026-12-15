import { useState, useEffect } from 'react';
import { CheckCircle2, Gift } from 'lucide-react';

const RewardPoints = ({ availablePoints, points, onPointsChange }) => {
  const maxPoints = availablePoints || 0;
  const [useMax, setUseMax] = useState(true);
  const [inputPoints, setInputPoints] = useState(maxPoints); // local input state

  useEffect(() => {
    // When availablePoints change, reset input
    setInputPoints(maxPoints);
  }, [maxPoints]);

  const handleCheckboxChange = (e) => {
    const checked = e.target.checked;
    setUseMax(checked);
    const newPoints = checked ? maxPoints : 0;
    setInputPoints(newPoints); // update local input
  };

  const handleInputChange = (e) => {
    const value = Number(e.target.value);
    const clampedValue = Math.max(
      0,
      Math.min(Number.isNaN(value) ? 0 : value, maxPoints),
    ); // between 0 and availablePoints
    setInputPoints(clampedValue);
    if (clampedValue !== maxPoints) {
      setUseMax(false);
    }
  };

  const handleApply = (e) => {
    e.preventDefault();
    onPointsChange(inputPoints); // only update parent on Apply
  };

  return (
    <section
      aria-labelledby="reward-points-heading"
      className="ds-card p-4 sm:p-5"
    >
      <h3
        id="reward-points-heading"
        className="flex items-center gap-2 text-base font-bold text-[var(--primaryColor)]"
      >
        <Gift
          className="size-4 shrink-0 text-[var(--secondaryColor)]"
          aria-hidden="true"
        />
        Reward points
      </h3>

      <p className="mt-1.5 text-sm leading-relaxed text-[var(--ds-ink-soft)]">
        You have{' '}
        <strong className="font-semibold tabular-nums text-[var(--primaryColor)]">
          {maxPoints}
        </strong>{' '}
        points available. 1 point = Tk. 1 off your order.
      </p>

      <div className="mt-3 flex items-center gap-2">
        <label htmlFor="reward-points-input" className="sr-only">
          Points to use
        </label>
        <input
          id="reward-points-input"
          type="number"
          min={0}
          max={maxPoints}
          inputMode="numeric"
          value={inputPoints}
          onChange={handleInputChange}
          className="min-w-0 flex-1 rounded-xl border border-[var(--ds-chaff)] bg-white px-3.5 py-2.5 text-sm font-medium tabular-nums text-[var(--primaryColor)] outline-none transition placeholder:text-gray-400 focus:border-[var(--secondaryColor)] focus:ring-2 focus:ring-[var(--secondaryColor)]/25"
        />
        <button
          type="button"
          onClick={handleApply}
          className="ds-btn ds-btn-primary shrink-0 px-4 py-2.5"
        >
          Apply
        </button>
      </div>

      <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-[var(--ds-ink-soft)]">
        <input
          type="checkbox"
          checked={useMax}
          onChange={handleCheckboxChange}
          className="size-4 shrink-0 accent-[var(--secondaryColor)]"
        />
        Use all{' '}
        <span className="font-medium tabular-nums text-[var(--primaryColor)]">
          {maxPoints} points
        </span>
      </label>

      {points > 0 && (
        <p className="mt-2.5 flex items-center gap-1.5 text-sm font-medium text-[var(--ds-green-ink)]">
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          {points} points applied − Tk. {Number(points).toLocaleString()} off
        </p>
      )}
    </section>
  );
};

export default RewardPoints;
