// import { Wheat, Filter, Cog, Layers, PackageCheck } from 'lucide-react';
//
// const steps = [
//   {
//     step: 'ধাপ ০১',
//     title: 'ধান গ্রহণ',
//     desc: 'ধান গ্রহণ করে প্রক্রিয়াজাতকরণের জন্য প্রস্তুত করা হয়।',
//     icon: Wheat,
//   },
//   {
//     step: 'ধাপ ০২',
//     title: 'পরিষ্কারকরণ',
//     desc: 'ছাঁটাইয়ের আগে ময়লা ও অপদ্রব্য সরানো হয়।',
//     icon: Filter,
//   },
//   {
//     step: 'ধাপ ০৩',
//     title: 'মিলিং',
//     desc: 'স্বয়ংক্রিয় খোসা ছাড়ানো ও ছাঁটাইয়ে বেরিয়ে আসে দানা।',
//     icon: Cog,
//   },
//   {
//     step: 'ধাপ ০৪',
//     title: 'গ্রেডিং',
//     desc: 'সমান মানের জন্য দানা বাছাই করা হয়।',
//     icon: Layers,
//   },
//   {
//     step: 'ধাপ ০৫',
//     title: 'প্যাকেজিং',
//     desc: 'তৈরি চাল প্যাক করে সরবরাহের জন্য প্রস্তুত করা হয়।',
//     icon: PackageCheck,
//   },
// ];
//
// export default function ProductionProcess() {
//   return (
//     <section className="bg-gradient-to-b from-[#e8f0d8] to-[#e2ecd0] px-6 py-16 font-['Hind_Siliguri',sans-serif] sm:px-10 lg:px-[76px] lg:py-24">
//       <div className="mx-auto max-w-[1280px]">
//         {/* Header */}
//         <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
//           <h2 className="text-4xl font-bold italic leading-tight text-[#14281a] sm:text-5xl lg:text-6xl">
//             <span className="text-[#6b5a24]">ধান</span> থেকে প্যাকেট
//           </h2>
//           <p className="text-base font-semibold text-[#4f6350] sm:pb-3">
//             উৎপাদন প্রক্রিয়া
//           </p>
//         </div>
//
//         {/* Steps */}
//         <ol className="mt-14 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:mt-16 lg:grid-cols-5">
//           {steps.map(({ step, title, desc, icon: Icon }) => (
//             <li key={step}>
//               <div className="flex h-[60px] w-[60px] items-center justify-center rounded-full border border-[#e3d7b4] bg-white shadow-[0_6px_14px_rgba(107,90,36,0.14)]">
//                 <Icon
//                   className="h-6 w-6 text-[#6b5a24]"
//                   strokeWidth={1.5}
//                   aria-hidden="true"
//                 />
//               </div>
//
//               <p className="mt-10 text-sm font-semibold text-[#4f6350]">
//                 {step}
//               </p>
//               <h3 className="mt-2 text-2xl font-bold italic text-[#14281a]">
//                 {title}
//               </h3>
//               <p className="mt-3 max-w-[260px] text-[15px] leading-7 text-[#4f6350]">
//                 {desc}
//               </p>
//             </li>
//           ))}
//         </ol>
//       </div>
//     </section>
//   );
// }
//
// import { useEffect, useRef, useState } from 'react';
// import { Wheat, Filter, Cog, Layers, PackageCheck } from 'lucide-react';
//
// const steps = [
//   {
//     step: 'ধাপ ০১',
//     title: 'ধান গ্রহণ',
//     desc: 'ধান গ্রহণ করে প্রক্রিয়াজাতকরণের জন্য প্রস্তুত করা হয়।',
//     icon: Wheat,
//   },
//   {
//     step: 'ধাপ ০২',
//     title: 'পরিষ্কারকরণ',
//     desc: 'ছাঁটাইয়ের আগে ময়লা ও অপদ্রব্য সরানো হয়।',
//     icon: Filter,
//   },
//   {
//     step: 'ধাপ ০৩',
//     title: 'মিলিং',
//     desc: 'স্বয়ংক্রিয় খোসা ছাড়ানো ও ছাঁটাইয়ে বেরিয়ে আসে দানা।',
//     icon: Cog,
//   },
//   {
//     step: 'ধাপ ০৪',
//     title: 'গ্রেডিং',
//     desc: 'সমান মানের জন্য দানা বাছাই করা হয়।',
//     icon: Layers,
//   },
//   {
//     step: 'ধাপ ০৫',
//     title: 'প্যাকেজিং',
//     desc: 'তৈরি চাল প্যাক করে সরবরাহের জন্য প্রস্তুত করা হয়।',
//     icon: PackageCheck,
//   },
// ];
//
// export default function ProductionProcess() {
//   const ref = useRef(null);
//   const [visible, setVisible] = useState(false);
//
//   // One staggered reveal when the section scrolls into view
//   useEffect(() => {
//     const el = ref.current;
//     if (!el) return;
//     const io = new IntersectionObserver(
//       ([entry]) => {
//         if (entry.isIntersecting) {
//           setVisible(true);
//           io.disconnect();
//         }
//       },
//       { threshold: 0.2 },
//     );
//     io.observe(el);
//     return () => io.disconnect();
//   }, []);
//
//   return (
//     <section
//       ref={ref}
//       className="relative overflow-hidden bg-gradient-to-b from-[#e8f0d8] to-[#dfe9c9] px-6 py-16 font-['Hind_Siliguri',sans-serif] sm:px-10 lg:px-[76px] lg:py-24"
//     >
//       {/* Soft background glows */}
//       <div
//         aria-hidden="true"
//         className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#f3f1d2]/70 blur-3xl"
//       />
//       <div
//         aria-hidden="true"
//         className="pointer-events-none absolute -bottom-32 -right-24 h-80 w-80 rounded-full bg-[#c9d9a8]/60 blur-3xl"
//       />
//
//       <div className="relative mx-auto max-w-[1280px]">
//         {/* Header */}
//         <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
//           <div>
//             <h2 className="text-4xl font-bold italic leading-tight text-[#14281a] sm:text-5xl lg:text-6xl">
//               <span className="text-[#6b5a24]">ধান</span> থেকে প্যাকেট
//             </h2>
//             <div className="mt-4 h-[3px] w-16 rounded-full bg-gradient-to-r from-[#6b5a24] to-[#c9b97a]" />
//           </div>
//           <p className="inline-flex w-fit items-center gap-2 rounded-full border border-[#c9b97a]/60 bg-white/50 px-4 py-1.5 text-sm font-semibold text-[#4f6350] backdrop-blur sm:mb-2">
//             <span className="h-1.5 w-1.5 rounded-full bg-[#6b5a24]" />
//             উৎপাদন প্রক্রিয়া
//           </p>
//         </div>
//
//         {/* Steps */}
//         <ol className="mt-14 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:mt-16 lg:grid-cols-5">
//           {steps.map(({ step, title, desc, icon: Icon }, i) => (
//             <li
//               key={step}
//               style={{ transitionDelay: visible ? `${i * 110}ms` : '0ms' }}
//               className={`group relative transition-all duration-700 ease-out motion-reduce:transition-none ${
//                 visible
//                   ? 'translate-y-0 opacity-100'
//                   : 'translate-y-5 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100'
//               }`}
//             >
//               {/* Connector to next step */}
//               {i < steps.length - 1 && (
//                 <span
//                   aria-hidden="true"
//                   className="absolute -right-4 left-[76px] top-[30px] hidden border-t-2 border-dashed border-[#c9b97a] lg:block"
//                 />
//               )}
//
//               {/* Icon badge */}
//               <div className="relative flex h-[60px] w-[60px] items-center justify-center rounded-full border border-[#e3d7b4] bg-white shadow-[0_6px_16px_rgba(107,90,36,0.16)] transition-all duration-300 group-hover:-translate-y-1 group-hover:border-[#14281a] group-hover:bg-[#14281a] group-hover:shadow-[0_12px_24px_rgba(20,40,26,0.28)]">
//                 <Icon
//                   className="h-6 w-6 text-[#6b5a24] transition-colors duration-300 group-hover:text-[#f3e9c0]"
//                   strokeWidth={1.5}
//                   aria-hidden="true"
//                 />
//               </div>
//
//               {/* Step label */}
//               <p className="mt-9 inline-block rounded-full bg-[#6b5a24]/10 px-3 py-0.5 text-xs font-semibold text-[#6b5a24]">
//                 {step}
//               </p>
//
//               <h3 className="mt-3 text-2xl font-bold italic text-[#14281a] transition-colors duration-300 group-hover:text-[#6b5a24]">
//                 {title}
//               </h3>
//
//               <p className="mt-3 max-w-[260px] text-[15px] leading-7 text-[#4f6350]">
//                 {desc}
//               </p>
//             </li>
//           ))}
//         </ol>
//       </div>
//     </section>
//   );
// }

import { useEffect, useRef, useState } from 'react';
import { Cog, Filter, Layers, PackageCheck, Wheat } from 'lucide-react';

const steps = [
  {
    step: 'ধাপ ০১',
    title: 'ধান গ্রহণ',
    desc: 'ধান গ্রহণ করে প্রক্রিয়াজাতকরণের জন্য প্রস্তুত করা হয়।',
    icon: Wheat,
  },
  {
    step: 'ধাপ ০২',
    title: 'পরিষ্কারকরণ',
    desc: 'ছাঁটাইয়ের আগে ময়লা ও অপদ্রব্য সরানো হয়।',
    icon: Filter,
  },
  {
    step: 'ধাপ ০৩',
    title: 'মিলিং',
    desc: 'স্বয়ংক্রিয় খোসা ছাড়ানো ও ছাঁটাইয়ে বেরিয়ে আসে দানা।',
    icon: Cog,
  },
  {
    step: 'ধাপ ০৪',
    title: 'গ্রেডিং',
    desc: 'সমান মানের জন্য দানা বাছাই করা হয়।',
    icon: Layers,
  },
  {
    step: 'ধাপ ০৫',
    title: 'প্যাকেজিং',
    desc: 'তৈরি চাল প্যাক করে সরবরাহের জন্য প্রস্তুত করা হয়।',
    icon: PackageCheck,
  },
];

export default function ProductionProcess({
  id = 'production-process',
  ariaLabelledby = 'production-process-heading',
} = {}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  // One staggered reveal when the section scrolls into view
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      id={id}
      aria-labelledby={ariaLabelledby}
      className="relative overflow-hidden brandGradientBg px-6 py-16 font-['Hind_Siliguri',sans-serif] sm:px-10 lg:px-[76px] lg:py-24"
    >
      {/* Soft background glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#f3f1d2]/70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-24 h-80 w-80 rounded-full bg-[#c9d9a8]/60 blur-3xl"
      />

      <div className="relative mx-auto max-w-[1280px]">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-4xl font-bold italic leading-tight text-[#14281a] sm:text-5xl lg:text-6xl">
              <span className="text-[#6b5a24]">ধান</span> থেকে প্যাকেট
            </h2>
            <div className="mt-4 h-[3px] w-16 rounded-full bg-gradient-to-r from-[#6b5a24] to-[#c9b97a]" />
          </div>
          <p className="inline-flex w-fit items-center gap-2 rounded-full border border-[#c9b97a]/60 bg-white/50 px-4 py-1.5 text-sm font-semibold text-[#4f6350] backdrop-blur sm:mb-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#6b5a24]" />
            উৎপাদন প্রক্রিয়া
          </p>
        </div>

        {/* About + Mission */}
        <div className="mt-10 grid gap-8 lg:mt-12 lg:grid-cols-[1.35fr_1fr] lg:items-stretch lg:gap-12">
          <div className="max-w-xl space-y-4">
            <p className="text-xl font-semibold italic leading-snug text-[#14281a] sm:text-2xl">
              তাওহীদ অটো রাইস মিল একটি সহজ বিশ্বাসের উপর গড়ে উঠেছে — ভালো চাল
              হবে সবসময়ই ভালো।
            </p>
            <p className="text-base leading-8 text-[#4f6350]">
              আমাদের স্বয়ংক্রিয় প্রক্রিয়াজাতকরণ কারখানা প্রতিটি ধাপে আনে
              নির্ভুলতা, প্রতিদিন উৎপাদন করে ৪৮ টন চাল। কাটারি থেকে মিনিকেট —
              প্রতিটি জাত প্রক্রিয়াজাত হয় একই যত্নে, একই মানে: সেরা মানের চাল।
              আমাদের সব চাল বাজারে আসে আমাদের ট্রেডমার্ক জিনিয়া™ নামে।
            </p>
          </div>

          <aside className="relative overflow-hidden rounded-2xl bg-[#14281a] p-7 text-[#f3e9c0] shadow-[0_16px_36px_rgba(20,40,26,0.25)] sm:p-8">
            <Wheat
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-6 -right-4 h-36 w-36 rotate-12 text-[#f3e9c0]/10"
              strokeWidth={1}
            />
            <div className="mb-4 h-[3px] w-10 rounded-full bg-[#c9b97a]" />
            <h3 className="text-2xl font-bold italic text-[#f3e9c0]">
              আমাদের লক্ষ্য
            </h3>
            <p className="relative mt-3 text-base leading-8 text-[#e4ebd2]">
              সেরা মানের চাল সরবরাহ করা — যত্নে প্রক্রিয়াজাত, পাঁচটি জাতে,
              প্রতিদিন ৪৮ টন সক্ষমতায়।
            </p>
          </aside>
        </div>

        {/* Steps */}
        <ol className="mt-16 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:mt-16 lg:grid-cols-5">
          {steps.map(({ step, title, desc, icon: Icon }, i) => (
            <li
              key={step}
              style={{ transitionDelay: visible ? `${i * 110}ms` : '0ms' }}
              className={`group relative transition-all duration-700 ease-out motion-reduce:transition-none ${
                visible
                  ? 'translate-y-0 opacity-100'
                  : 'translate-y-5 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100'
              }`}
            >
              {/* Connector to next step */}
              {i < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className="absolute -right-4 left-[76px] top-[30px] hidden border-t-2 border-dashed border-[#c9b97a] lg:block"
                />
              )}

              {/* Icon badge */}
              <div className="relative flex h-[60px] w-[60px] items-center justify-center rounded-full border border-[#e3d7b4] bg-white shadow-[0_6px_16px_rgba(107,90,36,0.16)] transition-all duration-300 group-hover:-translate-y-1 group-hover:border-[#14281a] group-hover:bg-[#14281a] group-hover:shadow-[0_12px_24px_rgba(20,40,26,0.28)]">
                <Icon
                  className="h-6 w-6 text-[#6b5a24] transition-colors duration-300 group-hover:text-[#f3e9c0]"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              </div>

              {/* Step label */}
              <p className="mt-9 inline-block rounded-full bg-[#6b5a24]/10 px-3 py-0.5 text-xs font-semibold text-[#6b5a24]">
                {step}
              </p>

              <h3 className="mt-3 text-2xl font-bold italic text-[#14281a] transition-colors duration-300 group-hover:text-[#6b5a24]">
                {title}
              </h3>

              <p className="mt-3 max-w-[260px] text-[15px] leading-7 text-[#4f6350]">
                {desc}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
