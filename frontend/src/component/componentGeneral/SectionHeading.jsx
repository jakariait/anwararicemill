// /**
//  * Shared section heading: display title + optional supporting line + optional
//  * action pill. Every homepage band renders its heading through this component
//  * so size, weight, color and rhythm stay identical across sections.
//  */
// const SectionHeading = ({
//   id,
//   title,
//   sub,
//   action,
//   align = 'center',
//   className = '',
// }) => {
//   const centered = align === 'center';
//
//   return (
//     <div
//       className={`mb-8 sm:mb-12 ${centered ? 'flex flex-col items-center text-center' : ''} ${className}`}
//     >
//       <div className={centered ? 'max-w-2xl' : 'max-w-3xl'}>
//         <h2
//           id={id}
//           className="text-3xl font-bold italic leading-tight text-[var(--primaryColor)] sm:text-4xl"
//         >
//           {title}
//         </h2>
//         {sub && (
//           <p className="mt-4 text-base leading-relaxed text-[var(--ds-ink-soft)] sm:text-lg">
//             {sub}
//           </p>
//         )}
//       </div>
//       {action && <div className="mt-6">{action}</div>}
//     </div>
//   );
// };
//
// export default SectionHeading;

/**
 * Shared section heading: display title + optional supporting line + optional
 * action pill. Every homepage band renders its heading through this component
 * so size, weight, color and rhythm stay identical across sections.
 *
 * Optional additions (existing usages are unaffected):
 *  - eyebrow: small label with a leading line above the title
 *  - variant="bold": heavy uppercase title (used for the rice mill products)
 */
const SectionHeading = ({
  id,
  title,
  sub,
  action,
  eyebrow,
  variant = 'default',
  align = 'center',
  className = '',
}) => {
  const centered = align === 'center';
  const bold = variant === 'bold';

  const titleClass = bold
    ? 'text-3xl font-black uppercase leading-tight tracking-tight text-[var(--primaryColor)] sm:text-5xl'
    : 'text-3xl font-bold italic leading-tight text-[var(--primaryColor)] sm:text-4xl';

  return (
    <div
      className={`mb-8 sm:mb-12 ${centered ? 'flex flex-col items-center text-center' : ''} ${className}`}
    >
      <div className={centered ? 'max-w-2xl' : 'max-w-3xl'}>
        {eyebrow && (
          <div
            className={`mb-3 flex items-center gap-4 ${centered ? 'justify-center' : ''}`}
          >
            <span
              className="h-px w-10 bg-[var(--primaryColor)] sm:w-12"
              aria-hidden="true"
            />
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-[var(--primaryColor)] sm:text-sm">
              {eyebrow}
            </p>
            {centered && (
              <span
                className="h-px w-10 bg-[var(--primaryColor)] sm:w-12"
                aria-hidden="true"
              />
            )}
          </div>
        )}
        <h2 id={id} className={titleClass}>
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
