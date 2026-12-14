/**
 * Shared section heading: display title + optional supporting line + optional
 * action pill. Every homepage band renders its heading through this component
 * so size, weight, color and rhythm stay identical across sections.
 */
const SectionHeading = ({
  id,
  title,
  sub,
  action,
  align = 'center',
  className = '',
}) => {
  const centered = align === 'center';

  return (
    <div
      className={`mb-8 sm:mb-12 ${centered ? 'flex flex-col items-center text-center' : ''} ${className}`}
    >
      <div className={centered ? 'max-w-2xl' : 'max-w-3xl'}>
        <h2
          id={id}
          className="text-3xl font-bold italic leading-tight text-[var(--primaryColor)] sm:text-4xl"
        >
          {title}
        </h2>
        {sub && (
          <p className="mt-4 text-base leading-relaxed text-[var(--ds-ink-soft)] sm:text-lg">
            {sub}
          </p>
        )}
      </div>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
};

export default SectionHeading;
